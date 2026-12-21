"""Squelettes de musée grandeur nature (mètres) : vertèbres une à une (corps + épine + apophyses), côtes courbes,
bassin, omoplates, membres en os longs à têtes articulaires, griffes, crânes avec orbites et dents, et tiges de
soutien en métal. SKEL_trex, SKEL_tricera, SKEL_stego, SKEL_mammouth, SKEL_cerf (mégacéros).
Blender : x = longueur (tête vers +x), z = haut, y = côté."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math
from mathutils import Vector
from blib import reset, sel

OUT = '/home/claude/blender/out/'
MATS = {}
def mat(name, c, rough=0.7, metal=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[x ** 2.2 for x in c], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    MATS[name] = m; return m
BONE = lambda: mat('bone', (0.9, 0.84, 0.7), 0.65)
BONE2 = lambda: mat('bone2', (0.88, 0.8, 0.64), 0.7)
DARK = lambda: mat('socket', (0.18, 0.14, 0.1), 0.9)
IRON = lambda: mat('iron', (0.12, 0.12, 0.13), 0.4, 0.6)
PARTS = []

def link(o, m):
    o.data.materials.clear(); o.data.materials.append(m); PARTS.append(o); return o
def ell(c, r, m=None, rot=(0, 0, 0), sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=c); o = bpy.context.object; o.scale = r; o.rotation_euler = rot
    return link(o, m or BONE())
def rod(a, b, r0, r1=None, m=None, n=8):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length
    if L < 1e-5: return None
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r0, radius2=r1 if r1 is not None else r0, depth=L, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return link(o, m or BONE())
def bone(a, b, r, m=None):
    """os long : fût fin + deux têtes articulaires arrondies"""
    rod(a, b, r * 0.62, r * 0.55, m); ell(a, (r, r, r), m, sub=1); ell(b, (r * 0.85, r * 0.85, r * 0.85), m, sub=1)
def curve_pts(pts, n):
    """courbe lisse (Catmull-Rom) échantillonnée en n points"""
    P = [Vector(p) for p in pts]; out = []
    for k in range(n):
        t = k / (n - 1) * (len(P) - 1); i = min(int(t), len(P) - 2); u = t - i
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u))
    return out
def tube(pts, r0, r1, m=None, n=24, ring=6):
    """tube effilé le long d'une courbe (côtes, défenses, bois, cornes)"""
    P = curve_pts(pts, n); bm = bmesh.new(); rings = []
    for k, p in enumerate(P):
        t = P[min(k + 1, n - 1)] - P[max(k - 1, 0)]; t.normalize(); up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        a = t.cross(up).normalized(); b = t.cross(a).normalized(); r = r0 + (r1 - r0) * k / (n - 1)
        rings.append([bm.verts.new(p + (a * math.cos(j / ring * 2 * math.pi) + b * math.sin(j / ring * 2 * math.pi)) * r) for j in range(ring)])
    for k in range(n - 1):
        for j in range(ring): bm.faces.new((rings[k][j], rings[k][(j + 1) % ring], rings[k + 1][(j + 1) % ring], rings[k + 1][j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    me = bpy.data.meshes.new('tube'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('tube', me); bpy.context.scene.collection.objects.link(o)
    return link(o, m or BONE())

def spine(pts, n, size, spin=1.0, ribs=None, plates=None):
    """colonne : n vertèbres le long de la courbe ; size(u) = taille ; spin(u) = hauteur de l'épine ; ribs = (u0, u1, longueur(u), largeur)"""
    P = curve_pts(pts, n); out = []
    for k, p in enumerate(P):
        u = k / (n - 1); s = size(u); t = (P[min(k + 1, n - 1)] - P[max(k - 1, 0)]).normalized()
        ell(p, (s * 0.55, s * 0.5, s * 0.5), sub=1)                                        # corps vertébral
        h = s * (spin(u) if callable(spin) else spin)
        if h > 0.02: rod(p + Vector((0, 0, s * 0.3)), p + Vector((-t.x * h * 0.3, 0, s * 0.3 + h)), s * 0.22, s * 0.1)   # épine dorsale inclinée vers l'arrière
        if s > 0.06: rod(p + Vector((0, -s * 0.75, 0.05 * s)), p + Vector((0, s * 0.75, 0.05 * s)), s * 0.1, s * 0.1)     # apophyses transverses
        out.append((p, u, s))
    if ribs:
        u0, u1, length, width = ribs
        for p, u, s in out:
            if u < u0 or u > u1: continue
            L = length((u - u0) / (u1 - u0))
            for sy in (-1, 1):   # côte : part du haut de la vertèbre, s'écarte, descend et revient vers le dessous
                tube([p + Vector((0, sy * s * 0.6, s * 0.2)), p + Vector((0.02 * L, sy * width * 0.85, -L * 0.15)), p + Vector((-0.06 * L, sy * width, -L * 0.55)), p + Vector((-0.12 * L, sy * width * 0.55, -L * 0.95))], s * 0.16, s * 0.07, n=12, ring=5)
    if plates:
        for i, (p, u, s) in enumerate(out):
            hgt = plates(u)
            if hgt < 0.05: continue
            sy = 1 if i % 2 else -1
            bm = bmesh.new(); vs = [bm.verts.new(v) for v in [p + Vector((-hgt * 0.45, sy * 0.06, s * 0.35)), p + Vector((hgt * 0.45, sy * 0.06, s * 0.35)), p + Vector((hgt * 0.1, sy * 0.1, s * 0.35 + hgt)), p + Vector((-hgt * 0.25, sy * 0.1, s * 0.35 + hgt * 0.8))]]
            bm.faces.new(vs); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.05); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('plate'); bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new('plate', me); bpy.context.scene.collection.objects.link(o); link(o, BONE2())
    return out

def leg(chain, r, toes=3, toe_len=0.3, claw=True, side=1):
    """membre : suite d'articulations (hanche → genou → cheville → pied), doigts en éventail"""
    for a, b in zip(chain, chain[1:]): bone(a, b, r); r *= 0.82
    foot = Vector(chain[-1])
    for k in range(toes):
        a = (k - (toes - 1) / 2) * 0.35
        tip = foot + Vector((math.cos(a) * toe_len, side * 0 + math.sin(a) * toe_len, -foot.z + 0.03))
        mid = foot.lerp(tip, 0.55) + Vector((0, 0, 0.02))
        bone(foot, mid, r * 0.55); bone(mid, tip, r * 0.45)
        if claw: rod(tip, tip + Vector((math.cos(a) * 0.08, math.sin(a) * 0.08, -0.03)), r * 0.25, 0.005, BONE2())

def skull(c, L, H, W, teeth=True, beak=False):
    """crâne : boîte crânienne + museau, grandes orbites et fenêtres sombres, mâchoire inférieure, dents"""
    c = Vector(c)
    ell(c, (L * 0.32, W * 0.5, H * 0.45)); ell(c + Vector((L * 0.32, 0, -H * 0.05)), (L * 0.36, W * 0.36, H * 0.33))
    for sy in (-1, 1):
        ell(c + Vector((L * 0.05, sy * W * 0.42, H * 0.12)), (L * 0.09, W * 0.12, H * 0.14), DARK(), sub=1)    # orbite
        ell(c + Vector((L * 0.28, sy * W * 0.33, H * 0.02)), (L * 0.11, W * 0.08, H * 0.09), DARK(), sub=1)    # fenêtre antorbitaire
        ell(c + Vector((L * 0.58, sy * W * 0.16, H * 0.1)), (L * 0.05, W * 0.06, H * 0.05), DARK(), sub=1)      # narine
        tube([c + Vector((-L * 0.15, sy * W * 0.3, -H * 0.3)), c + Vector((L * 0.3, sy * W * 0.32, -H * 0.42)), c + Vector((L * 0.62, sy * W * 0.16, -H * 0.36))], H * 0.1, H * 0.06, n=10)   # mâchoire
    if teeth and not beak:
        for k in range(9):
            x = L * (0.0 + k * 0.07)
            for sy in (-1, 1):
                p = c + Vector((x, sy * W * (0.3 - k * 0.015), -H * 0.3)); rod(p, p + Vector((0.01, 0, -H * (0.16 - k * 0.008))), H * 0.035, 0.004, BONE2(), n=5)
    if beak: rod(c + Vector((L * 0.6, 0, -H * 0.05)), c + Vector((L * 0.85, 0, -H * 0.3)), H * 0.15, 0.01, BONE2(), n=8)

def supports(pts, base=0.0):
    for p in pts: rod((p[0], p[1], base), p, 0.025, 0.025, IRON(), n=6); ell((p[0], p[1], base + 0.02), (0.09, 0.09, 0.02), IRON(), sub=1)

def finish(name):
    sel(PARTS); bpy.ops.object.join(); o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); bpy.ops.object.shade_smooth()
    PARTS.clear(); return o

# ---------------------------------------------------------------- Tyrannosaure (≈ 12 m, hanche ≈ 3,6 m)
def trex():
    sp = spine([(-6.6, 0, 1.0), (-4.5, 0, 2.2), (-2, 0, 3.3), (0, 0, 3.75), (1.6, 0, 3.75), (2.9, 0, 3.4), (3.6, 0, 3.65), (4.15, 0, 3.6)], 46,
               lambda u: 0.07 + 0.25 * math.sin(math.pi * min(1, u * 1.35)) if u < 0.82 else 0.2,
               lambda u: 1.6 if 0.35 < u < 0.75 else 0.9, ribs=(0.47, 0.76, lambda v: 1.5 * math.sin(math.pi * (0.25 + 0.75 * v)), 0.62))
    skull((4.6, 0, 3.5), 1.75, 0.9, 0.7)
    # gastralia (côtes du ventre)
    for k in range(8): x = 0.4 + k * 0.28; tube([(x, -0.45, 2.35), (x + 0.05, 0, 2.2), (x, 0.45, 2.35)], 0.025, 0.025, n=8, ring=4)
    ell((0.1, 0, 3.4), (0.9, 0.42, 0.45))                                     # bassin (ilion)
    rod((0.1, 0, 3.0), (0.6, 0, 1.9), 0.12, 0.2)                              # pubis avec sa « botte »
    ell((0.7, 0, 1.85), (0.4, 0.15, 0.1))
    for sy in (-1, 1):
        leg([(0.0, sy * 0.48, 3.25), (0.8, sy * 0.55, 1.85), (-0.15, sy * 0.5, 0.75), (0.25, sy * 0.5, 0.12)], 0.2, toes=3, toe_len=0.55, side=sy)
        ell((2.6, sy * 0.45, 3.05), (0.35, 0.06, 0.12), rot=(0, 0.6, 0))   # omoplate
        bone((2.75, sy * 0.48, 2.85), (3.05, sy * 0.5, 2.55), 0.06); bone((3.05, sy * 0.5, 2.55), (3.3, sy * 0.5, 2.6), 0.05)   # petits bras
        for k in range(2): rod((3.3, sy * 0.5, 2.6), (3.45, sy * (0.47 + k * 0.06), 2.52), 0.02, 0.004, BONE2(), n=5)
    supports([(-3.6, 0, 2.6), (1.2, 0, 3.5), (3.9, 0, 3.4)])
    return finish('SKEL_trex')

# ---------------------------------------------------------------- Tricératops (≈ 8 m, quadrupède)
def tricera():
    spine([(-4.2, 0, 0.9), (-2.6, 0, 1.6), (-1.0, 0, 2.3), (0.8, 0, 2.45), (2.0, 0, 2.1), (2.6, 0, 1.8)], 40,
          lambda u: 0.08 + 0.2 * math.sin(math.pi * min(1, u * 1.2)), lambda u: 0.9 if 0.3 < u < 0.85 else 0.4,
          ribs=(0.45, 0.92, lambda v: 1.4 * math.sin(math.pi * (0.2 + 0.8 * v)), 0.75))
    c = Vector((3.1, 0, 1.75)); skull(c, 1.5, 0.75, 0.78, teeth=False, beak=True)
    bm = bmesh.new(); vs = []                                                  # collerette osseuse avec fenêtres
    for k in range(17):
        a = -math.pi * 0.85 + k / 16 * math.pi * 1.7; vs.append(bm.verts.new(c + Vector((-0.35 - 0.25 * math.cos(a) * 0.3, 1.0 * math.sin(a), 0.55 + 0.85 * math.cos(a) * 0.6))))
    cv = bm.verts.new(c + Vector((-0.1, 0, 0.2)))
    for k in range(16): bm.faces.new((cv, vs[k], vs[k + 1]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.06); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('frill'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('frill', me); bpy.context.scene.collection.objects.link(o); link(o, BONE())
    for sy in (-1, 1): ell(c + Vector((-0.45, sy * 0.45, 0.85)), (0.08, 0.2, 0.22), DARK(), sub=1)
    for k in range(9): a = -math.pi * 0.8 + k / 8 * math.pi * 1.6; ell(c + Vector((-0.6, 1.02 * math.sin(a), 0.55 + 0.52 * math.cos(a))), (0.07, 0.07, 0.07), BONE2(), sub=1)   # épines du bord
    for sy in (-1, 1): tube([c + Vector((0.1, sy * 0.25, 0.25)), c + Vector((0.55, sy * 0.3, 0.75)), c + Vector((1.1, sy * 0.28, 0.95))], 0.11, 0.012, BONE2(), n=12)   # grandes cornes
    tube([c + Vector((0.75, 0, 0.12)), c + Vector((0.95, 0, 0.35))], 0.07, 0.01, BONE2(), n=6)
    ell((-0.2, 0, 2.15), (0.8, 0.5, 0.35))
    for sy in (-1, 1):
        leg([(-0.3, sy * 0.55, 2.0), (0.1, sy * 0.6, 1.1), (-0.25, sy * 0.58, 0.38), (0.0, sy * 0.58, 0.1)], 0.17, toes=4, toe_len=0.32, side=sy)
        ell((1.6, sy * 0.6, 1.9), (0.45, 0.07, 0.18), rot=(0, 0.7, 0))
        leg([(1.75, sy * 0.68, 1.55), (1.9, sy * 0.75, 0.85), (1.75, sy * 0.72, 0.3), (1.9, sy * 0.72, 0.08)], 0.15, toes=5, toe_len=0.25, side=sy)
    supports([(-2.0, 0, 1.75), (0.6, 0, 2.35)])
    return finish('SKEL_tricera')

# ---------------------------------------------------------------- Stégosaure (≈ 8 m, plaques et piques)
def stego():
    spine([(-4.3, 0, 1.3), (-2.8, 0, 2.2), (-1.0, 0, 3.0), (0.6, 0, 2.8), (2.0, 0, 1.9), (3.1, 0, 1.25), (3.6, 0, 1.2)], 44,
          lambda u: 0.07 + 0.17 * math.sin(math.pi * min(1, u * 1.15)), lambda u: 0.8,
          ribs=(0.4, 0.75, lambda v: 1.45 * math.sin(math.pi * (0.2 + 0.8 * v)), 0.72),
          plates=lambda u: 0.0 if u < 0.15 or u > 0.85 or int(u * 44) % 2 else 0.22 + 0.42 * math.sin(math.pi * (u - 0.15) / 0.7))
    skull((3.8, 0, 1.18), 0.7, 0.32, 0.3)
    for sy in (-1, 1):
        for k in range(2): tube([(-4.0 + k * 0.45, sy * 0.05, 1.35), (-4.1 + k * 0.45, sy * 0.45, 1.65), (-4.3 + k * 0.45, sy * 0.75, 1.75)], 0.07, 0.008, BONE2(), n=8)   # thagomizer
        leg([(-1.2, sy * 0.45, 2.7), (-0.8, sy * 0.5, 1.5), (-1.15, sy * 0.48, 0.45), (-0.95, sy * 0.48, 0.1)], 0.17, toes=3, toe_len=0.3, side=sy)
        leg([(1.5, sy * 0.5, 1.75), (1.65, sy * 0.55, 0.95), (1.5, sy * 0.52, 0.32), (1.62, sy * 0.52, 0.08)], 0.12, toes=5, toe_len=0.2, side=sy)
    ell((-1.1, 0, 2.75), (0.75, 0.45, 0.35))
    supports([(-2.6, 0, 2.1), (0.4, 0, 2.7), (2.6, 0, 1.55)])
    return finish('SKEL_stego')

# ---------------------------------------------------------------- Mammouth (≈ 5 m, défenses spiralées)
def mammouth():
    spine([(-2.3, 0, 2.1), (-1.6, 0, 2.6), (-0.2, 0, 3.0), (1.0, 0, 3.15), (1.6, 0, 2.9), (2.0, 0, 2.7)], 34,
          lambda u: 0.1 + 0.08 * math.sin(math.pi * u), lambda u: 2.4 * math.sin(math.pi * min(1, max(0, (u - 0.45) / 0.45))) + 0.3,
          ribs=(0.3, 0.82, lambda v: 1.5 * math.sin(math.pi * (0.2 + 0.8 * v)), 0.8))
    c = Vector((2.35, 0, 3.0)); ell(c, (0.42, 0.36, 0.52)); ell(c + Vector((0.3, 0, -0.4)), (0.26, 0.28, 0.34))
    for sy in (-1, 1):
        ell(c + Vector((0.18, sy * 0.36, 0.05)), (0.09, 0.08, 0.1), DARK(), sub=1)
        tube([c + Vector((0.45, sy * 0.25, -0.55)), c + Vector((1.1, sy * 0.55, -1.2)), c + Vector((1.8, sy * 0.75, -0.9)), c + Vector((1.9, sy * 0.4, -0.2)), c + Vector((1.5, sy * 0.15, 0.1))], 0.13, 0.03, BONE2(), n=30, ring=8)   # défenses
    ell((-1.6, 0, 2.5), (0.45, 0.6, 0.4))
    for sy in (-1, 1):
        leg([(-1.6, sy * 0.55, 2.3), (-1.45, sy * 0.58, 1.3), (-1.55, sy * 0.56, 0.35), (-1.45, sy * 0.56, 0.08)], 0.17, toes=5, toe_len=0.18, claw=False, side=sy)
        ell((1.3, sy * 0.62, 2.6), (0.4, 0.07, 0.35), rot=(0, 0.4, 0))
        leg([(1.4, sy * 0.66, 2.2), (1.45, sy * 0.68, 1.2), (1.4, sy * 0.66, 0.35), (1.5, sy * 0.66, 0.08)], 0.18, toes=5, toe_len=0.18, claw=False, side=sy)
    supports([(0.2, 0, 3.0), (2.2, 0, 2.6)])
    return finish('SKEL_mammouth')

# ---------------------------------------------------------------- Mégacéros (cerf géant, bois palmés de ≈ 3,4 m)
def cerf():
    spine([(-1.45, 0, 1.35), (-1.2, 0, 1.55), (-0.3, 0, 1.75), (0.6, 0, 1.85), (1.0, 0, 1.9), (1.35, 0, 2.3), (1.6, 0, 2.55)], 34,
          lambda u: 0.05 + 0.04 * math.sin(math.pi * u), lambda u: 2.8 * math.sin(math.pi * min(1, max(0, (u - 0.45) / 0.3))) + 0.6 if u < 0.8 else 0.4,
          ribs=(0.32, 0.72, lambda v: 0.95 * math.sin(math.pi * (0.2 + 0.8 * v)), 0.42))
    c = Vector((1.85, 0, 2.5)); ell(c, (0.22, 0.14, 0.16)); ell(c + Vector((0.3, 0, -0.08)), (0.25, 0.08, 0.08))
    for sy in (-1, 1):
        ell(c + Vector((0.05, sy * 0.13, 0.04)), (0.05, 0.04, 0.05), DARK(), sub=1)
        base = c + Vector((-0.08, sy * 0.1, 0.15))
        tube([base, base + Vector((-0.15, sy * 0.35, 0.25)), base + Vector((-0.2, sy * 0.75, 0.4))], 0.045, 0.035, n=10)   # merrain
        palm = base + Vector((-0.2, sy * 0.75, 0.4))
        bm = bmesh.new(); vs = [bm.verts.new(palm)]
        for k in range(9):   # empaumure : large palme avec andouillers
            a = -0.2 + k / 8 * 1.9; r = 0.95 + 0.25 * (k % 2)
            vs.append(bm.verts.new(palm + Vector((-math.sin(a) * r * 0.6 - 0.1, sy * (0.55 + math.cos(a) * r * 0.55), math.cos(a) * r * 0.35 + 0.35))))
        for k in range(1, 9): bm.faces.new((vs[0], vs[k], vs[k + 1]))
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.035); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('palm'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('palm', me); bpy.context.scene.collection.objects.link(o); link(o, BONE2())
        for k in range(1, 10, 2): p = vs[k].co.copy() if False else None
        for k in range(9):
            a = -0.2 + k / 8 * 1.9; r = 1.05 + 0.25 * (k % 2); tip = palm + Vector((-math.sin(a) * r * 0.62 - 0.1, sy * (0.55 + math.cos(a) * r * 0.58), math.cos(a) * r * 0.38 + 0.38))
            rod(tip - Vector((0, sy * 0.06, 0.02)), tip + Vector((-0.04, sy * 0.12, 0.08)), 0.025, 0.004, BONE2(), n=5)
        tube([base + Vector((0.05, 0, 0)), base + Vector((0.3, sy * 0.15, 0.1)), base + Vector((0.45, sy * 0.2, 0.25))], 0.03, 0.006, BONE2(), n=8)   # andouiller frontal
    for sy in (-1, 1):
        leg([(-1.1, sy * 0.2, 1.55), (-0.85, sy * 0.22, 1.0), (-1.1, sy * 0.21, 0.55), (-1.0, sy * 0.21, 0.06)], 0.06, toes=2, toe_len=0.1, claw=False, side=sy)
        ell((0.75, sy * 0.22, 1.7), (0.22, 0.04, 0.18), rot=(0, 0.5, 0))
        leg([(0.85, sy * 0.24, 1.45), (0.8, sy * 0.25, 0.85), (0.85, sy * 0.24, 0.4), (0.9, sy * 0.24, 0.06)], 0.055, toes=2, toe_len=0.1, claw=False, side=sy)
    ell((-1.05, 0, 1.6), (0.18, 0.16, 0.11))
    supports([(-0.4, 0, 1.75), (0.9, 0, 1.85), (1.6, 0, 2.4)])
    return finish('SKEL_cerf')

if __name__ == '__main__':
    reset(); roots = [f() for f in (trex, tricera, stego, mammouth, cerf)]
    sel(roots); bpy.ops.export_scene.gltf(filepath=OUT + 'skel.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('ok', [(r.name, round(r.dimensions.x, 1), round(r.dimensions.z, 1), len(r.data.polygons)) for r in roots])
