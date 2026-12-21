"""Fleurs façon île cosy : 8 espèces (tulipe, rose, cosmos, pensée, anémone, lys, jacinthe, chrysanthème),
chacune en touffe de 3 fleurs sur une rosette de feuilles. Pétales en gris dégradé (le jeu les teinte à la couleur
voulue), cœurs et feuilles en couleur fixe. Sortie : out/flowers.glb (FL2_<espèce>)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from blib import *
from trees2 import vc_material

OUT = '/home/claude/blender/out/'

class Mesh:
    def __init__(self): self.bm = bmesh.new(); self.col = self.bm.loops.layers.color.new('Col')
    def petal(self, outline, M, size, c0, c1, curl=0.15, lift=0.0, seg=1):
        """pétale plat posé dans le repère M (x largeur, y longueur, z dessus) ; c0 couleur au pied, c1 au bout ; curl creuse, lift relève le bout"""
        cy = 0.35; ctr = self.bm.verts.new(M @ Vector((0, cy * size, 0)))
        def z(x, y): return -curl * size * (abs(x) * 1.6) + lift * size * y * y
        vs = [self.bm.verts.new(M @ Vector((x * size, y * size, z(x, y)))) for x, y in outline]; n = len(vs)
        for k in range(n):
            f = self.bm.faces.new((ctr, vs[k], vs[(k + 1) % n]))
            for l in f.loops:
                if l.vert is ctr: c = c0
                else:
                    y = outline[vs.index(l.vert)][1]; t = max(0, min(1, y)); c = tuple(a + (b - a) * t for a, b in zip(c0, c1))
                l[self.col] = (*c, 1)
        return self
    def blob(self, loc, r, scale, color, sub=2):
        bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=r, matrix=Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1)))
        for f in self.bm.faces:
            for l in f.loops:
                if l[self.col][3] == 0 or (l[self.col][0] == 1 and l[self.col][1] == 1 and l[self.col][2] == 1 and l[self.col][3] == 1 and getattr(self, '_fresh', True)): pass
        # couleur des nouvelles faces : celles sans couleur posée (valeur par défaut = blanc opaque) -> on repère par une marque
        return self
    def obj(self, name, mat):
        me = bpy.data.meshes.new(name); self.bm.normal_update(); self.bm.to_mesh(me); self.bm.free()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
        for p in me.polygons: p.use_smooth = True
        return o

def colored_sphere(loc, r, scale, color, name, sub=2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r, matrix=Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1)))
    col = bm.loops.layers.color.new('Col')
    for f in bm.faces:
        for l in f.loops: l[col] = (*color, 1)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return o

def frame(origin, up, out):
    """repère : y = 'out' (direction du pétale), z = up (dessus du pétale)"""
    y = out.normalized(); z = (up - y * up.dot(y)).normalized(); x = y.cross(z)
    return Matrix(((x.x, y.x, z.x, origin.x), (x.y, y.y, z.y, origin.y), (x.z, y.z, z.z, origin.z), (0, 0, 0, 1)))

def rot_dir(a, e):   # direction horizontale a, relevée de e
    return Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))

ROUND = [(0, 0), (0.22, 0.12), (0.36, 0.4), (0.38, 0.68), (0.28, 0.9), (0.12, 1.0), (-0.12, 1.0), (-0.28, 0.9), (-0.38, 0.68), (-0.36, 0.4), (-0.22, 0.12)]
WIDE = [(0, 0), (0.3, 0.12), (0.5, 0.42), (0.52, 0.72), (0.4, 0.94), (0.18, 1.02), (-0.18, 1.02), (-0.4, 0.94), (-0.52, 0.72), (-0.5, 0.42), (-0.3, 0.12)]
NOTCH = [(0, 0), (0.16, 0.15), (0.3, 0.55), (0.32, 0.92), (0.18, 1.0), (0.08, 0.92), (0, 0.98), (-0.08, 0.92), (-0.18, 1.0), (-0.32, 0.92), (-0.3, 0.55), (-0.16, 0.15)]
POINT = [(0, 0), (0.18, 0.15), (0.24, 0.45), (0.18, 0.78), (0, 1.0), (-0.18, 0.78), (-0.24, 0.45), (-0.18, 0.15)]
NARROW = [(0, 0), (0.08, 0.2), (0.1, 0.6), (0.07, 0.92), (0, 1.0), (-0.07, 0.92), (-0.1, 0.6), (-0.08, 0.2)]
LEAF = [(0, 0), (0.18, 0.12), (0.28, 0.4), (0.24, 0.7), (0.12, 0.9), (0, 1.0), (-0.12, 0.9), (-0.24, 0.7), (-0.28, 0.4), (-0.18, 0.12)]

W = (1, 1, 1); G = (0.62, 0.62, 0.62)
def g(v): return (v, v, v)

def head(P, H, sp, at):
    """une fleur posée en 'at' (centre, face vers le haut et un peu vers l'avant)"""
    up = Vector((0, -0.6, 1)).normalized()
    if sp == 'tulipe':   # coupe fermée de 6 pétales
        for k in range(6):
            a = k / 6 * 2 * math.pi + (0.5 if k >= 3 else 0); r = 0.0 if k < 3 else 0.012; d = rot_dir(a, 0)
            M = frame(at + d * 0.012 + Vector((0, 0, -0.01)), d, Vector((0, 0, 1)) + d * (0.22 if k < 3 else 0.3))
            P.petal(WIDE, M, 0.12, g(0.62), W, curl=0.26, lift=-0.12)
    elif sp == 'rose':   # coupe serrée : anneaux de pétales arrondis qui s'enroulent vers le centre
        for ring, (n, e, s_, rr, z) in enumerate([(3, 1.5, 0.055, 0.01, 0.035), (4, 1.42, 0.065, 0.024, 0.024), (5, 1.3, 0.075, 0.038, 0.012), (6, 1.12, 0.085, 0.05, 0.0), (7, 0.85, 0.08, 0.06, -0.01)]):
            for k in range(n):
                a = k / n * 2 * math.pi + ring * 0.8; d = rot_dir(a, 0)
                M = frame(at + d * rr + Vector((0, 0, z - 0.03)), d * math.sin(e) - Vector((0, 0, 1)) * math.cos(e) * 0.3, rot_dir(a, e))
                P.petal(ROUND, M, s_ * 1.1, g(0.5 + ring * 0.1), W, curl=0.32, lift=-0.18)
    elif sp in ('cosmos', 'anemone', 'pensee'):
        n, out, s, lift = {'cosmos': (8, NOTCH, 0.12, 0.05), 'anemone': (6, ROUND, 0.12, 0.12), 'pensee': (5, WIDE, 0.1, 0.0)}[sp]
        for k in range(n):
            a = k / n * 2 * math.pi + (0.3 if sp == 'pensee' else 0); d = rot_dir(a, 0.15)
            M = frame(at + Vector((0, 0, 0.002 * k)), up, d - up * d.dot(up))
            c0 = g(0.35) if sp == 'pensee' else g(0.8); P.petal(out, M, s * (1.12 if sp == 'pensee' and k in (0, 1) else 1), c0, W, curl=0.08, lift=lift)
        cc = {'cosmos': (0.96, 0.78, 0.18), 'anemone': (0.12, 0.1, 0.16), 'pensee': (0.98, 0.82, 0.2)}[sp]
        H.append(colored_sphere(at + up * 0.01, 0.028 if sp != 'anemone' else 0.034, (1, 1, 0.55), cc, 'heart'))
        if sp == 'anemone':
            for k in range(12):
                a = k / 12 * 2 * math.pi; H.append(colored_sphere(at + up * 0.015 + rot_dir(a, 0) * 0.045, 0.008, (1, 1, 1), (0.2, 0.16, 0.28), 'heart', 1))
    elif sp == 'lys':   # trompette de 6 pétales pointus recourbés
        for k in range(6):
            a = k / 6 * 2 * math.pi; d = rot_dir(a, 0.75)
            d = rot_dir(a, 1.0); M = frame(at, Vector((0, 0, 1)) * 0.3 - rot_dir(a, 0), d); P.petal(POINT, M, 0.15, g(0.7), W, curl=0.2, lift=-0.35)
        for k in range(5):
            a = k / 5 * 2 * math.pi; H.append(colored_sphere(at + rot_dir(a, 1.0) * 0.08, 0.011, (1, 1, 1.6), (0.72, 0.36, 0.12), 'heart', 1))
    elif sp == 'chrysantheme':   # pompon dense de petits pétales arrondis
        for ring, (n, e, s_) in enumerate([(16, 0.1, 0.075), (14, 0.45, 0.07), (12, 0.8, 0.062), (9, 1.12, 0.052), (5, 1.42, 0.04)]):
            for k in range(n):
                a = k / n * 2 * math.pi + ring * 0.4; d = rot_dir(a, e)
                M = frame(at + Vector((0, 0, 0.012 * ring)), Vector((0, 0, 1)) - rot_dir(a, 0) * math.sin(e) * 0.8, d); P.petal(ROUND, M, s_, g(0.6 + ring * 0.09), W, curl=0.3, lift=0.2)
    elif sp == 'jacinthe':   # épi de petites fleurs étoilées tournées vers l'extérieur
        for k in range(20):
            t = k / 20; a = k * 2.4; z = t * 0.2; rr = 0.05 * (1 - t * 0.5); d = rot_dir(a, 0.15); c = at + Vector((0, 0, z - 0.06)) + rot_dir(a, 0) * rr
            side = Vector((0, 0, 1)).cross(d).normalized(); upv = d.cross(side)
            for q in range(5):
                b = q / 5 * 2 * math.pi; out = side * math.cos(b) + upv * math.sin(b)
                P.petal(ROUND, frame(c, d, out), 0.032, g(0.75), W, curl=0.15, lift=0.3)
            H.append(colored_sphere(c + d * 0.004, 0.006, (1, 1, 1), (0.95, 0.95, 0.85), 'heart', 1))

def leaves_rosette(L, n, length, seed, upright=0.5):
    rnd = random.Random(seed)
    for k in range(n):
        a = k / n * 2 * math.pi + rnd.random() * 0.4; d = rot_dir(a, upright * (0.6 + rnd.random() * 0.6))
        M = frame(Vector((0, 0, 0.01)), Vector((0, 0, 1)) - rot_dir(a, 0) * 0.5, d)
        L.petal(LEAF, M, length * (0.8 + rnd.random() * 0.4), (0.22, 0.45, 0.18), (0.42, 0.72, 0.3), curl=0.2, lift=-0.25)

def stem(L, a, b, r=0.009):
    d = (b - a); n = 6
    for k in range(n):
        t0 = k / n * 2 * math.pi; t1 = (k + 1) / n * 2 * math.pi; side = d.orthogonal().normalized(); s2 = d.normalized().cross(side)
        o0 = side * math.cos(t0) * r + s2 * math.sin(t0) * r; o1 = side * math.cos(t1) * r + s2 * math.sin(t1) * r
        vs = [L.bm.verts.new(p) for p in (a + o0, a + o1, b + o1, b + o0)]; f = L.bm.faces.new(vs)
        for l in f.loops: l[L.col] = (0.3, 0.55, 0.22, 1)

def clump(sp, seed):
    rnd = random.Random(seed); P = Mesh(); L = Mesh(); H = []
    heads = [(Vector((-0.07, 0.03, 0.24)), 0), (Vector((0.08, 0.05, 0.28)), 1), (Vector((0.0, -0.08, 0.2)), 2)]
    if sp == 'jacinthe': heads = [(Vector((-0.06, 0.02, 0.22)), 0), (Vector((0.07, 0.04, 0.26)), 1)]
    if sp == 'lys': heads = [(Vector((-0.08, 0.03, 0.34)), 0), (Vector((0.09, 0.0, 0.38)), 1)]
    for at, k in heads:
        stem(L, Vector((at.x * 0.3, at.y * 0.3, 0)), at + Vector((0, 0, 0.012)))
        H.append(colored_sphere(at + Vector((0, 0, 0.004)), 0.022 if sp in ('lys', 'tulipe', 'rose') else 0.016, (1, 1, 0.8), (0.3, 0.55, 0.22), 'heart', 2))   # calice vert qui relie la tige à la fleur
        head(P, H, sp, at)
    leaves_rosette(L, {'tulipe': 4, 'jacinthe': 5, 'lys': 6}.get(sp, 7), {'tulipe': 0.24, 'jacinthe': 0.2, 'lys': 0.2}.get(sp, 0.16), seed, {'tulipe': 1.1, 'jacinthe': 1.0, 'lys': 0.9}.get(sp, 0.45))
    root = bpy.data.objects.new('FL2_' + sp, None); bpy.context.scene.collection.objects.link(root)
    pm = P.obj('petals', vc_material('pet', 0.55)); lm = L.obj('leaves', vc_material('lf', 0.7)); pm.parent = root; lm.parent = root
    hm = vc_material('heart', 0.5)
    for h in H: h.data.materials.append(hm); h.parent = root
    return root

if __name__ == '__main__':
    reset()
    for k, sp in enumerate(['tulipe', 'rose', 'cosmos', 'pensee', 'anemone', 'lys', 'jacinthe', 'chrysantheme']): clump(sp, 3 + k)
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + 'flowers.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('ok', [o.name for o in bpy.data.objects if o.parent is None])
