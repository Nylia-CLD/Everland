"""Ferme aux abeilles v2 : tonneau à douelles, ruche sauvage en goutte, pot de miel en verre à couvercle vichy,
pots en terre avec cuillère à miel, sac de Poufs en toile nouée, étal de miel avec auvent festonné.
Les ruches ouvragées sont reprises de bees.py. Sortie : out/bees.glb"""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from blib import *
from bees import mat, box, slab, group, hive, paint
from trees2 import vc_material

OUT = '/home/claude/blender/out/'
VC = None
def vcm():
    global VC
    if VC is None: VC = vc_material('vcol', 0.6)
    return VC

def lathe(name, prof, n=32, color=None, m=None, cap_top=True, cap_bot=True, colfn=None):
    """surface de révolution : prof = [(rayon, z)], de bas en haut ; colfn(k, q) -> couleur du sommet"""
    bm = bmesh.new(); col = bm.loops.layers.color.new('Col'); rings = []
    for q, (r, z) in enumerate(prof): rings.append([bm.verts.new((math.cos(k / n * 2 * math.pi) * r, math.sin(k / n * 2 * math.pi) * r, z)) for k in range(n)])
    faces = []
    for q in range(len(prof) - 1):
        for k in range(n): faces.append((bm.faces.new((rings[q][k], rings[q][(k + 1) % n], rings[q + 1][(k + 1) % n], rings[q + 1][k])), k, q))
    if cap_bot and prof[0][0] > 1e-4: faces.append((bm.faces.new(rings[0][::-1]), 0, 0))
    if cap_top and prof[-1][0] > 1e-4: faces.append((bm.faces.new(rings[-1]), 0, len(prof) - 1))
    for f, k, q in faces:
        for l in f.loops:
            kk = rings[min(q + 1, len(rings) - 1)].index(l.vert) if l.vert in rings[min(q + 1, len(rings) - 1)] else (rings[q].index(l.vert) if l.vert in rings[q] else k)
            c = colfn(kk, q) if colfn else (color or (1, 1, 1)); l[col] = (*c, 1)
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    o.data.materials.append(m or vcm()); return o

def srgb(c): return tuple(c)   # les couleurs par sommet sont lues telles quelles par le jeu

# ---------------------------------------------------------------- tonneau
def barrel():
    P = []; H = 0.78; n = 20
    def R(z): return 0.27 * (1 + 0.13 * (1 - ((z - H / 2) / (H / 2)) ** 2))
    rnd = random.Random(4)
    tones = [srgb((0.5 + rnd.random() * 0.08, 0.34 + rnd.random() * 0.05, 0.21 + rnd.random() * 0.03)) for _ in range(n)]
    prof = [(R(z) , z) for z in [i / 10 * H for i in range(11)]]
    # douelles : chaque bande verticale a sa teinte, avec un liseré sombre (joint)
    def cf(k, q):
        return tones[(k // 2) % n] if k % 2 == 0 else tuple(x * 0.62 for x in tones[(k // 2) % n])
    body = lathe('barrel', prof, n * 2, colfn=cf, cap_top=False, cap_bot=True); P.append(body)
    # bord supérieur (jable) qui dépasse un peu et fond enfoncé
    rim = lathe('rim', [(R(H) * 0.94, H - 0.06), (R(H) * 0.94, H), (R(H) * 1.0, H + 0.012), (R(H), H - 0.02)], 40, color=srgb((0.58, 0.38, 0.22))); P.append(rim)
    head = lathe('head', [(R(H) * 0.94, H - 0.045), (0, H - 0.045)], 40, color=srgb((0.7, 0.5, 0.32)), cap_top=False, cap_bot=False); P.append(head)
    for k in range(5):   # planches du fond
        o = box((-0.18 + k * 0.09, 0, H - 0.044), (0.004, R(H) * 1.7 * math.sqrt(max(0.05, 1 - ((-0.18 + k * 0.09) / (R(H) * 0.94)) ** 2)), 0.003), mat('joint', (0.4, 0.26, 0.15)), 0); P.append(o)
    # cerclages métalliques ajustés au galbe
    for z in (0.07, 0.2, H - 0.2, H - 0.07):
        P.append(lathe('hoop', [(R(z - 0.022) + 0.004, z - 0.022), (R(z - 0.022) + 0.012, z - 0.016), (R(z + 0.022) + 0.012, z + 0.016), (R(z + 0.022) + 0.004, z + 0.022)], 40, m=mat('iron', (0.24, 0.23, 0.22), 0.45, 0.7), cap_top=False, cap_bot=False))
        for k in range(4):
            a = k / 4 * 2 * math.pi + 0.4; s = Vector((math.cos(a), math.sin(a), 0)) * (R(z) + 0.014)
            P.append(paint(sphere((s.x, s.y, z), 0.008, sub=1), mat('rivet', (0.34, 0.32, 0.3), 0.4, 0.8)))
    # bonde
    P.append(paint(cyl((R(H / 2) - 0.01, 0, H / 2), (R(H / 2) + 0.02, 0, H / 2), 0.03, 0.026, 12), mat('bung', (0.5, 0.33, 0.2))))
    return group('BR_tonneau', P)

# ---------------------------------------------------------------- ruche sauvage
def wild_comb():
    P = []
    # goutte : ventrue et arrondie en bas, qui s'affine vers le haut jusqu'à la branche
    prof = []
    for i in range(21):
        t = i / 20; z = t * 0.5
        r = 0.18 * math.sin(math.pi * min(1.0, t * 1.55)) ** 0.6 if t < 0.32 else 0.18 * (1 - ((t - 0.32) / 0.68) ** 1.6 * 0.94)
        prof.append((max(0.006, r), z))
    def cf(k, q): t = q / 20; return (0.97 - 0.1 * t, 0.6 - 0.1 * t + 0.05 * math.sin(k * 0.9) * 0, 0.14)
    body = lathe('comb', prof, 36, colfn=cf); P.append(body)
    # alvéoles en creux sur le devant bas : cadre clair + fond foncé, à fleur de la surface
    amber = mat('cellb', (0.66, 0.34, 0.06), 0.25, emit=0.05); rimm = mat('cellr', (1.0, 0.76, 0.3), 0.5)
    for j in range(3):
        for i in range(-2, 3):
            x = (i + (j % 2) * 0.5) * 0.05; z = 0.1 + j * 0.044
            if abs(x) > 0.12 - j * 0.015: continue
            rr = [p for p in prof if abs(p[1] - z) < 0.016]; rad = rr[0][0] if rr else 0.17
            yy = -math.sqrt(max(0.0, rad ** 2 - x ** 2)); nrm = Vector((x, yy, 0)).normalized()
            loc = Vector((x, yy, z)) + nrm * 0.004
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.024, depth=0.01, location=loc); c = bpy.context.object
            c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(nrm); paint(c, rimm); P.append(c)
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.017, depth=0.01, location=loc + nrm * 0.003); d = bpy.context.object
            d.rotation_mode = 'QUATERNION'; d.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(nrm); paint(d, amber); P.append(d)
    # attache : bout de branche
    br = cyl((-0.1, 0, 0.53), (0.12, 0, 0.55), 0.02, 0.016, 10); paint(br, mat('twig', (0.45, 0.3, 0.18))); P.append(br)
    st = cyl((0, 0, 0.48), (0, 0, 0.54), 0.012, 0.016, 8); paint(st, mat('twig', (0.45, 0.3, 0.18))); P.append(st)
    return group('IT_ruche_sauvage', P)

# ---------------------------------------------------------------- pot de miel (verre, couvercle vichy, étiquette)
def gingham_disc(name, r, z, droop=0.05, color=(0.85, 0.2, 0.22)):
    bm = bmesh.new(); col = bm.loops.layers.color.new('Col'); N = 14; vs = {}
    for i in range(N + 1):
        for j in range(N + 1):
            x = (i / N - 0.5) * 2 * r * 1.25; y = (j / N - 0.5) * 2 * r * 1.25; d = math.hypot(x, y)
            zz = z - max(0, d - r * 0.82) * droop * 6 + (0.006 * math.sin(math.atan2(y, x) * 7) if d > r * 0.85 else 0)
            vs[i, j] = bm.verts.new((x * (1 if d <= r * 0.85 else 0.9), y * (1 if d <= r * 0.85 else 0.9), zz))
    c1 = srgb(color); w = (1, 1, 1); mid = tuple((a + 1) / 2 for a in c1)
    for i in range(N):
        for j in range(N):
            f = bm.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
            c = c1 if (i % 2 and j % 2) else (w if not (i % 2 or j % 2) else mid)
            for l in f.loops: l[col] = (*c, 1)
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    sd = o.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.004; apply_all(o); o.data.materials.append(vcm())
    for p in o.data.polygons: p.use_smooth = True
    return o

def jar(at=(0, 0, 0), s=1.0, lid=(0.85, 0.2, 0.22)):
    x, y, z = at; P = []
    hon = mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12)
    glass = mat('glass', (0.9, 0.95, 0.98), 0.05, alpha=0.35)
    # miel à l'intérieur (un peu plus petit) puis verre autour
    h = lathe('honey', [(0.064 * s, 0.006 * s), (0.068 * s, 0.03 * s), (0.068 * s, 0.13 * s), (0.06 * s, 0.15 * s)], 24, m=hon); P.append(h)
    gl = lathe('glass', [(0.06 * s, 0), (0.072 * s, 0.01 * s), (0.074 * s, 0.14 * s), (0.064 * s, 0.165 * s), (0.056 * s, 0.17 * s), (0.056 * s, 0.19 * s)], 28, m=glass, cap_top=False); P.append(gl)
    lid_ = gingham_disc('lid', 0.07 * s, 0.195 * s, 0.05 * s, lid); P.append(lid_)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.061 * s, minor_radius=0.005 * s, location=(0, 0, 0.18 * s)); t = bpy.context.object; paint(t, mat('twine', (0.82, 0.68, 0.45))); P.append(t)
    for sx in (-1, 1):   # petit nœud de ficelle
        P.append(paint(sphere((sx * 0.014 * s, -0.062 * s, 0.18 * s), 0.012 * s, (1.3, 0.5, 0.7), 1), mat('twine', (0.82, 0.68, 0.45))))
    # étiquette crème avec une abeille stylisée
    lab = lathe('label', [(0.0745 * s, 0.05 * s), (0.0745 * s, 0.105 * s)], 28, color=srgb((0.97, 0.92, 0.8)), cap_top=False, cap_bot=False)
    bm = bmesh.new(); bm.from_mesh(lab.data); kill = [f for f in bm.faces if f.calc_center_median().y > -0.02 * s]; bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(lab.data); bm.free(); P.append(lab)
    P.append(paint(sphere((0, -0.076 * s, 0.078 * s), 0.011 * s, (1.4, 0.4, 1), 1), mat('beeY', (0.98, 0.78, 0.15))))
    P.append(paint(sphere((0, -0.077 * s, 0.078 * s), 0.0115 * s, (0.35, 0.4, 1.02), 1), mat('beeK', (0.12, 0.1, 0.08))))
    for o in P: o.location = (o.location.x + x, o.location.y + y, o.location.z + z)
    return P

def pots():
    P = []; terr = (0.8, 0.46, 0.28)
    for k, (x, y, s, c) in enumerate([(0, 0, 1.25, terr), (0.24, 0.1, 0.9, (0.94, 0.88, 0.74)), (-0.21, 0.12, 1.0, (0.74, 0.42, 0.26))]):
        prof = [(0.07 * s, 0), (0.12 * s, 0.05 * s), (0.135 * s, 0.13 * s), (0.11 * s, 0.22 * s), (0.075 * s, 0.26 * s), (0.08 * s, 0.28 * s), (0.085 * s, 0.29 * s), (0.07 * s, 0.29 * s), (0.065 * s, 0.27 * s)]
        def cf(kk, q, c=c): return srgb(tuple(v * (0.88 if q in (5, 6) else 1) for v in c))
        o = lathe('pot', prof, 28, colfn=cf, cap_top=False); o.location = (x, y, 0); P.append(o)
        hz = 0.265 * s; P.append(paint(lathe('hn', [(0.066 * s, hz), (0, hz + 0.01 * s)], 20, m=mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12), cap_top=False, cap_bot=False), mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12)))
        P[-1].location = (x, y, 0)
        if k == 0:   # cuillère à miel en bois qui dépasse + coulure
            P.append(paint(cyl((x + 0.02, y, 0.2), (x + 0.11, y - 0.02, 0.48), 0.01, 0.012, 8), mat('dip', (0.72, 0.52, 0.32))))
            for q in range(4):
                P.append(paint(cyl((x + 0.02 + q * 0.0, y, 0.2 + q * 0.016), (x + 0.02, y, 0.215 + q * 0.016), 0.022 - abs(q - 1.5) * 0.003, 0.022 - abs(q - 1.5) * 0.003, 10), mat('dip', (0.72, 0.52, 0.32))))
            P.append(paint(cyl((x + 0.09 * s, y - 0.06, 0.25), (x + 0.1 * s, y - 0.07, 0.17), 0.012, 0.008, 8), mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12)))
    return group('PT_miel', P)

# ---------------------------------------------------------------- sac de Poufs
def money_bag(name):
    P = []; cloth = srgb((0.84, 0.68, 0.42)); dark = srgb((0.7, 0.54, 0.32))
    prof = [(0.0, 0.0), (0.1, 0.005), (0.17, 0.04), (0.2, 0.1), (0.2, 0.17), (0.17, 0.24), (0.11, 0.29), (0.065, 0.315), (0.055, 0.33)]
    def cf(k, q): return dark if q in (0, 7) else tuple(v * (0.96 + 0.04 * math.sin(k * 1.3)) for v in cloth)
    body = lathe('bag', prof, 32, colfn=cf, cap_top=False); P.append(body)
    # collerette froncée au-dessus du lien
    fr = []
    for i in range(6):
        t = i / 5; fr.append((0.055 + 0.055 * t ** 0.8, 0.33 + 0.07 * t))
    col = lathe('frill', fr, 40, colfn=lambda k, q: cloth, cap_top=False, cap_bot=False)
    bm = bmesh.new(); bm.from_mesh(col.data)
    for v in bm.verts:
        a = math.atan2(v.co.y, v.co.x); t = (v.co.z - 0.33) / 0.07; f = 1 + 0.16 * math.sin(a * 10) * t; v.co.x *= f; v.co.y *= f
    bm.to_mesh(col.data); bm.free(); sd = col.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.008; apply_all(col); P.append(col)
    # lien en corde rouge + nœud
    bpy.ops.mesh.primitive_torus_add(major_radius=0.058, minor_radius=0.012, location=(0, 0, 0.325)); t = bpy.context.object; paint(t, mat('rope', (0.78, 0.16, 0.16), 0.6)); P.append(t)
    for sx in (-1, 1):
        P.append(paint(sphere((sx * 0.035, -0.06, 0.322), 0.028, (1.0, 0.45, 0.62), 2), mat('rope', (0.78, 0.16, 0.16), 0.6)))
        P.append(paint(cyl((sx * 0.012, -0.066, 0.315), (sx * 0.03, -0.08, 0.25), 0.01, 0.008, 8), mat('rope', (0.78, 0.16, 0.16), 0.6)))
    P.append(paint(sphere((0, -0.066, 0.323), 0.016, (1, 0.8, 1), 2), mat('rope', (0.78, 0.16, 0.16), 0.6)))
    # emblème des Poufs : étoile scintillante à 4 branches, imprimée à plat sur le ventre du sac
    bm = bmesh.new(); pts = []
    for k in range(16):
        a = k / 16 * 2 * math.pi + math.pi / 2; r = 0.085 if k % 4 == 0 else 0.03 if k % 4 == 2 else 0.04
        pts.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    c = bm.verts.new((0, 0, 0))
    for k in range(16): bm.faces.new((c, pts[k], pts[(k + 1) % 16]))
    me = bpy.data.meshes.new('star'); bm.to_mesh(me); bm.free(); so = bpy.data.objects.new('star', me); bpy.context.scene.collection.objects.link(so)
    # on plaque l'étoile sur la surface (courbure du sac)
    for v in me.vertices:
        z = 0.14 + v.co.z; rr = 0.2
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            if z0 <= z <= z1: rr = r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
        x = v.co.x; v.co = Vector((x, -math.sqrt(max(0.0, rr ** 2 - x ** 2)) - 0.004, z))
    sd = so.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.004; apply_all(so); paint(so, mat('starg', (1.0, 0.8, 0.2), 0.35, 0.4, emit=0.12)); P.append(so)
    return group(name, P)

# ---------------------------------------------------------------- étal de miel
def stall():
    P = []; wood = mat('stw', (0.6, 0.42, 0.27)); woodL = mat('stwl', (0.8, 0.62, 0.42)); woodD = mat('stwd', (0.42, 0.28, 0.17))
    W, D = 1.5, 0.7
    # comptoir : caisson en planches verticales + plateau épais
    P.append(box((0, 0, 0.42), (W, D, 0.84), wood, 0.012))
    for k in range(11): P.append(box((-W / 2 + 0.07 + k * (W - 0.14) / 10, -D / 2 - 0.006, 0.42), (0.012, 0.012, 0.78), woodD, 0.003))
    P.append(box((0, 0, 0.87), (W + 0.08, D + 0.08, 0.06), woodL, 0.015))
    P.append(box((0, -D / 2 - 0.02, 0.1), (W + 0.04, 0.04, 0.06), woodD, 0.01))
    # montants + étagère haute
    for x in (-W / 2 + 0.05, W / 2 - 0.05):
        for y in (D / 2 - 0.06,): P.append(box((x, y, 1.25), (0.08, 0.08, 0.8), wood, 0.01))
        P.append(box((x, -D / 2 + 0.06, 1.35), (0.07, 0.07, 1.0), wood, 0.01))
    P.append(box((0, D / 2 - 0.12, 1.2), (W - 0.1, 0.22, 0.03), woodL, 0.008))
    # auvent en toile rayée crème / miel, festonné, posé sur deux traverses
    P.append(box((0, -D / 2 + 0.06, 1.86), (W + 0.06, 0.06, 0.05), woodD, 0.01)); P.append(box((0, D / 2 - 0.06, 1.66), (W + 0.06, 0.06, 0.05), woodD, 0.01))
    bm = bmesh.new(); col = bm.loops.layers.color.new('Col'); NS = 10; NA = 6
    cream = srgb((0.98, 0.94, 0.84)); honey = srgb((0.95, 0.72, 0.28))
    def pt(i, j):
        u = i / NS; v = j / NA; x = (u - 0.5) * (W + 0.2); y = -D / 2 - 0.12 + v * (D + 0.12); z = 1.9 - v * 0.27 + 0.03 * math.sin(math.pi * v)
        return Vector((x, y, z))
    vs = {(i, j): bm.verts.new(pt(i, j)) for i in range(NS + 1) for j in range(NA + 1)}
    for i in range(NS):
        for j in range(NA):
            f = bm.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
            for l in f.loops: l[col] = (*(cream if i % 2 else honey), 1)
    # festons (demi-disques) sur le devant
    for i in range(NS):
        a0 = pt(i, 0); a1 = pt(i + 1, 0); mid = (a0 + a1) / 2; c = bm.verts.new(mid); ring = []
        for q in range(7):
            t = q / 6 * math.pi; ring.append(bm.verts.new(mid + Vector(((a1.x - a0.x) / 2 * math.cos(t) * -1, 0, -0.075 * math.sin(t)))))
        for q in range(6):
            f = bm.faces.new((c, ring[q], ring[q + 1]))
            for l in f.loops: l[col] = (*(cream if i % 2 else honey), 1)
    me = bpy.data.meshes.new('awning'); bm.normal_update(); bm.to_mesh(me); bm.free(); aw = bpy.data.objects.new('awning', me); bpy.context.scene.collection.objects.link(aw)
    sd = aw.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.012; apply_all(aw); aw.data.materials.append(vcm()); P.append(aw)
    # enseigne suspendue "goutte de miel" + écriteau
    P.append(box((0, -D / 2 - 0.02, 1.62), (0.52, 0.03, 0.16), woodL, 0.012))
    P.append(paint(sphere((0, -D / 2 - 0.045, 1.62), 0.045, (1, 0.3, 1.25), 2), mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12)))
    for sx in (-1, 1): P.append(paint(cyl((sx * 0.2, -D / 2 - 0.02, 1.7), (sx * 0.2, -D / 2 + 0.03, 1.84), 0.006, 0.006, 6), mat('twine', (0.82, 0.68, 0.45))))
    # pots sur le comptoir et sur l'étagère, rayons de miel, petit panier
    for (x, y, z, s_, lc) in [(-0.55, -0.12, 0.9, 1.0, (0.85, 0.2, 0.22)), (-0.36, -0.08, 0.9, 0.85, (0.3, 0.5, 0.85)), (0.3, -0.12, 0.9, 1.0, (0.3, 0.62, 0.32)), (0.48, -0.06, 0.9, 0.85, (0.85, 0.2, 0.22)),
                              (-0.5, D / 2 - 0.12, 1.215, 0.9, (0.85, 0.2, 0.22)), (-0.25, D / 2 - 0.12, 1.215, 0.9, (0.3, 0.5, 0.85)), (0.0, D / 2 - 0.12, 1.215, 0.9, (0.3, 0.62, 0.32)), (0.25, D / 2 - 0.12, 1.215, 0.9, (0.85, 0.2, 0.22)), (0.5, D / 2 - 0.12, 1.215, 0.9, (0.3, 0.5, 0.85))]:
        P += jar((x, y, z), s_, lc)
    comb = box((-0.05, -0.1, 0.92), (0.26, 0.16, 0.035), mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12), 0.01); P.append(comb)
    for i in range(4):
        for j in range(3):
            P.append(paint(cyl((-0.15 + i * 0.065 + (j % 2) * 0.03, -0.15 + j * 0.05, 0.936), (-0.15 + i * 0.065 + (j % 2) * 0.03, -0.15 + j * 0.05, 0.94), 0.022, 0.022, 6), mat('cellr', (1.0, 0.76, 0.3), 0.5)))
    return group('ST_miel', P)


# ---------------------------------------------------------------- ruche ouvragée (comme la référence)
def hex_grid(cx, y, cz, w, h, r, m, face_rot=None):
    out = []
    rows = int(h / (r * 1.5)); cols = int(w / (r * 1.75))
    for j in range(rows):
        for i in range(cols):
            x = cx - w / 2 + r + i * r * 1.75 + (j % 2) * r * 0.87; z = cz - h / 2 + r + j * r * 1.5
            if x > cx + w / 2 - r * 0.8: continue
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r * 0.92, depth=0.01, location=(x, y, z), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; paint(c, m); out.append(c)
    return out

def hive2(name, body, roof, vent):
    P = []; hon = mat('honey', (0.98, 0.62, 0.1), 0.2, emit=0.1); hon2 = mat('honeyD', (0.85, 0.5, 0.08), 0.3)
    P.append(box((0, 0, 0.04), (0.6, 0.5, 0.08), body, 0.01))
    for k, (z0, h) in enumerate([(0.08, 0.3), (0.4, 0.28)]):
        P.append(box((0, 0, z0 + h / 2), (0.56, 0.46, h - 0.02), body, 0.012))
        P.append(box((0, 0, z0 + h - 0.012), (0.6, 0.5, 0.03), body, 0.008))            # rebord qui dépasse
        # grille d'aération sombre sur le devant
        vx, vz, vw, vh = 0, z0 + h * 0.48, 0.36, h * 0.46
        P.append(box((vx, -0.232, vz), (vw, 0.01, vh), vent, 0.003))
        for q in range(9): P.append(box((vx - vw / 2 + (q + 0.5) * vw / 9, -0.238, vz), (0.006, 0.006, vh), body, 0))
        for q in range(5): P.append(box((vx, -0.239, vz - vh / 2 + (q + 0.5) * vh / 5), (vw, 0.006, 0.006), body, 0))
        P.append(box((vx, -0.236, vz + vh / 2 + 0.012), (vw + 0.04, 0.012, 0.018), body, 0.003)); P.append(box((vx, -0.236, vz - vh / 2 - 0.012), (vw + 0.04, 0.012, 0.018), body, 0.003))
    P.append(box((0, -0.236, 0.1), (0.14, 0.01, 0.02), vent, 0.003))                   # trou de vol
    # toit à deux pans en planches, débord généreux
    th = math.atan2(0.18, 0.28); ridge = Vector((0, 0, 0.862))   # pente identique au pignon : le toit repose dessus
    for sx in (-1, 1):
        down = Vector((sx * math.cos(th), 0, -math.sin(th)))
        P.append(slab(ridge, down, 0.42, 0.62, 0.035, roof))
        for q in range(3): P.append(slab(ridge + down * (0.02 + q * 0.13) + Vector((0, 0, 0.035)) - down.cross(Vector((0, 1, 0))) * 0, down, 0.01, 0.62, 0.012, roof))
    P.append(box((0, 0, 0.892), (0.06, 0.64, 0.04), roof, 0.012))
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.28, -0.23, 0.68), (0.28, -0.23, 0.68), (0, -0.23, 0.86), (-0.28, 0.23, 0.68), (0.28, 0.23, 0.68), (0, 0.23, 0.86)]]
    bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('gable'); bm.to_mesh(me); bm.free(); gb = bpy.data.objects.new('gable', me); bpy.context.scene.collection.objects.link(gb); gb.data.materials.append(body); P.append(gb)
    # cadre de rayons sorti et posé contre le côté droit
    fr = []; fw, fh = 0.2, 0.46
    for (x, z, w, h) in [(0, fh / 2, 0.025, fh + 0.02), (fw, fh / 2, 0.025, fh + 0.02), (fw / 2, 0, fw, 0.025), (fw / 2, fh, fw + 0.04, 0.03)]:
        fr.append(box((x, 0, z), (w, 0.02, h), body, 0.004))
    fr.append(box((fw / 2, 0.004, fh / 2), (fw - 0.02, 0.012, fh - 0.02), hon2, 0.002))
    fr += hex_grid(fw / 2, -0.004, fh / 2, fw - 0.03, fh - 0.03, 0.022, hon)
    for o in fr:
        bpy.context.view_layer.update(); mw = o.matrix_world.copy()
        M = Matrix.Translation((0.43, 0.1, 0.0)) @ Matrix.Rotation(-0.2, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'Z')
        o.matrix_world = M @ mw; P.append(o)
    return group(name, P)

# ---------------------------------------------------------------- ruche sauvage (référence : goutte orange striée, face coupée à 7 alvéoles)
def wild_comb2():
    P = []; prof = []
    for i in range(25):
        t = i / 24; z = t * 0.5
        r = 0.19 * (math.sin(math.pi * min(1, t / 0.4) * 0.5) ** 0.45) if t < 0.4 else 0.19 * (1 - ((t - 0.4) / 0.6) ** 1.5 * 0.92)
        prof.append((max(0.012, r), z))
    def cf(k, q): s_ = 0.5 + 0.5 * math.sin(k * 2.1 + q * 0.35) * math.sin(k * 0.7); return (0.95 - 0.1 * s_, 0.58 - 0.12 * s_, 0.12 + 0.03 * s_)
    body = lathe('comb', prof, 40, colfn=cf)
    plane_y = -0.125   # face avant aplatie (coupe nette) où se trouve le rayon
    bm = bmesh.new(); bm.from_mesh(body.data)
    for v in bm.verts:
        if v.co.y < plane_y and 0.07 < v.co.z < 0.31 and abs(v.co.x) < 0.115: v.co.y = plane_y
    bm.to_mesh(body.data); bm.free(); P.append(body)
    wall = mat('cellf', (0.78, 0.66, 0.24), 0.5); deep = mat('celld', (0.55, 0.27, 0.06), 0.45); deep2 = mat('celld2', (0.75, 0.4, 0.08), 0.4)
    ro = 0.041; cells = []
    for cx in range(-1, 2):
        for cz in range(-1, 2 if cx == 0 else 1):
            x = cx * ro * 1.5; zc = 0.19 + cz * ro * math.sqrt(3) + (ro * math.sqrt(3) / 2 if cx != 0 else 0)
            cells.append((x, zc))
    for (x, z) in cells:
        bm = bmesh.new(); ri = ro - 0.007; dep = 0.03; y0 = plane_y - 0.018
        H = lambda r, yy: [bm.verts.new((x + math.cos(k * math.pi / 3) * r, yy, z + math.sin(k * math.pi / 3) * r)) for k in range(6)]
        O, I_, Ob, Ib = H(ro, y0), H(ri, y0), H(ro, y0 + dep), H(ri, y0 + dep)
        for k in range(6):
            n_ = (k + 1) % 6; bm.faces.new((O[k], O[n_], I_[n_], I_[k])); bm.faces.new((O[n_], O[k], Ob[k], Ob[n_])); bm.faces.new((I_[k], I_[n_], Ib[n_], Ib[k]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('cell'); bm.to_mesh(me); bm.free(); c = bpy.data.objects.new('cell', me); bpy.context.scene.collection.objects.link(c); c.data.materials.append(wall); P.append(c)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=ri, depth=0.004, location=(x, plane_y - 0.002, z), rotation=(math.pi / 2, 0, 0)); d = bpy.context.object; d.rotation_euler = (math.pi / 2, 0, 0); paint(d, deep); P.append(d)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=ri * 0.55, depth=0.004, location=(x, plane_y - 0.004, z - ri * 0.25), rotation=(math.pi / 2, 0, 0)); e = bpy.context.object; e.rotation_euler = (math.pi / 2, 0, 0); paint(e, deep2); P.append(e)
    pts = [Vector((0, 0, 0.49)), Vector((0.012, 0.01, 0.54)), Vector((0.035, 0.02, 0.58)), Vector((0.07, 0.02, 0.6)), Vector((0.1, 0.015, 0.585))]
    for k_, (a, b) in enumerate(zip(pts, pts[1:])): P.append(paint(cyl(a, b, 0.026 * (1 - k_ * 0.17), 0.026 * (1 - (k_ + 1) * 0.17), 12), mat('combo', (0.86, 0.5, 0.12), 0.5)))
    g = group('IT_ruche_sauvage', P); g.rotation_euler = (0.2, 0, 0.35); return g

def honey_pot(at=(0, 0, 0), s=1.0, name=None):
    x, y, z = at; P = []
    outer = [(0.09, 0), (0.15, 0.02), (0.19, 0.07), (0.21, 0.14), (0.205, 0.21), (0.18, 0.27), (0.14, 0.31), (0.125, 0.33), (0.128, 0.35), (0.138, 0.365), (0.136, 0.375)]
    inner = [(0.118, 0.375), (0.108, 0.36), (0.104, 0.33)]
    prof = [(r * s, h * s) for r, h in outer + inner]
    pot = lathe('hpot', prof, 64, colfn=lambda k, q: (0.33, 0.18, 0.1), m=None, cap_top=False); pot.data.materials.clear(); pot.data.materials.append(mat('potgl', (0.34, 0.19, 0.11), 0.28)); P.append(pot)
    hz = 0.335 * s; hs = sphere((0, 0, hz), 0.104 * s, (1, 1, 0.12), 3); paint(hs, mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12)); P.append(hs)
    def R(zz):
        for (r0, z0), (r1, z1) in zip(outer, outer[1:]):
            if z0 <= zz <= z1: return r0 + (r1 - r0) * (zz - z0) / max(1e-6, z1 - z0)
        return outer[-1][0]
    # 7 coulures arrondies (gaussiennes) de longueurs différentes
    drips = [(0.2, 0.11), (1.05, 0.06), (1.9, 0.13), (2.75, 0.07), (3.6, 0.1), (4.5, 0.05), (5.35, 0.12)]
    def depth(a):
        d = 0.045
        for (c, L) in drips:
            da = math.atan2(math.sin(a - c), math.cos(a - c)); d = max(d, 0.045 + L * math.exp(-(da / 0.16) ** 2))
        return d
    n = 120; NV = 10; bm = bmesh.new(); col = bm.loops.layers.color.new('Col'); rings = []
    for q in range(NV + 1):
        t = q / NV; ring = []
        for k in range(n):
            a = k / n * 2 * math.pi; zk = 0.372 - (depth(a) + 0.006) * t
            off = 0.008 + 0.006 * math.sin(math.pi * t)   # bourrelet arrondi
            rr = R(zk) + off; ring.append(bm.verts.new((math.cos(a) * rr * s, math.sin(a) * rr * s, zk * s)))
        rings.append(ring)
    for q in range(NV):
        for k in range(n):
            f = bm.faces.new((rings[q][k], rings[q][(k + 1) % n], rings[q + 1][(k + 1) % n], rings[q + 1][k]))
            for l in f.loops: l[col] = (0.97, 0.9, 0.74, 1)
    me = bpy.data.meshes.new('glaze'); bm.normal_update(); bm.to_mesh(me); bm.free(); gz = bpy.data.objects.new('glaze', me); bpy.context.scene.collection.objects.link(gz)
    sd = gz.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.01 * s; apply_all(gz)
    for p_ in gz.data.polygons: p_.use_smooth = True
    gz.data.materials.append(mat('glazeC', (0.97, 0.9, 0.74), 0.35)); P.append(gz)
    for (c, L) in drips:   # bout de goutte bien rond, collé au pot
        zk = 0.372 - (0.045 + L + 0.006); rr = R(zk) + 0.008
        P.append(paint(sphere((math.cos(c) * rr * s, math.sin(c) * rr * s, (zk + 0.004) * s), 0.016 * s, (1, 1, 1.1), 2), mat('glazeC', (0.97, 0.9, 0.74), 0.35)))
    for o in P: o.location = (o.location.x + x, o.location.y + y, o.location.z + z)
    return group(name, P) if name else P

# ---------------------------------------------------------------- pot de miel en verre, tissu vichy bien drapé
def jar2(at=(0, 0, 0), s=1.0, lid=(0.86, 0.18, 0.2)):
    x, y, z = at; P = []
    hon = mat('honey', (0.98, 0.62, 0.1), 0.15, emit=0.12); glass = mat('glass', (0.92, 0.96, 1.0), 0.04, alpha=0.3)
    P.append(lathe('honey', [(0.064 * s, 0.006 * s), (0.07 * s, 0.03 * s), (0.07 * s, 0.14 * s), (0.058 * s, 0.158 * s)], 28, m=hon))
    P.append(lathe('glass', [(0.06 * s, 0), (0.074 * s, 0.012 * s), (0.076 * s, 0.145 * s), (0.064 * s, 0.168 * s), (0.058 * s, 0.172 * s), (0.058 * s, 0.19 * s)], 32, m=glass, cap_top=False))
    P.append(lathe('lidm', [(0.062 * s, 0.185 * s), (0.064 * s, 0.2 * s), (0.0, 0.203 * s)], 28, color=(0.9, 0.76, 0.32), cap_top=False, cap_bot=False))
    # tissu : disque à carreaux qui retombe en plis réguliers sous le col
    bm = bmesh.new(); colL = bm.loops.layers.color.new('Col'); NR, NA = 12, 64; R = 0.11 * s; rings = [[bm.verts.new((0, 0, 0.208 * s))]]
    for i in range(1, NR + 1):
        t = i / NR; ring = []
        for k in range(NA):
            a = k / NA * 2 * math.pi; rr = R * t
            if rr <= 0.066 * s: zz = 0.208 * s - 0.004 * t; rad = rr
            else: over = rr - 0.066 * s; zz = 0.205 * s - over * 1.15; rad = 0.068 * s + over * 0.35 * (1 + 0.35 * math.sin(a * 8))
            ring.append(bm.verts.new((math.cos(a) * rad, math.sin(a) * rad, zz)))
        rings.append(ring)
    red = lid; pink = tuple((c + 1) / 2 for c in lid); white = (1, 1, 1)
    def check(px, py):
        gx = int(math.floor((px / s + 0.2) / 0.012)); gy = int(math.floor((py / s + 0.2) / 0.012))
        return red if (gx % 2 and gy % 2) else (white if not (gx % 2 or gy % 2) else pink)
    for i in range(NR):
        for k in range(NA):
            if i == 0: vs = (rings[0][0], rings[1][k], rings[1][(k + 1) % NA])
            else: vs = (rings[i][k], rings[i + 1][k], rings[i + 1][(k + 1) % NA], rings[i][(k + 1) % NA])
            f = bm.faces.new(vs); c_ = f.calc_center_median()
            ang = math.atan2(c_.y, c_.x); dist = (i + 0.5) / NR * R
            cc = check(math.cos(ang) * dist, math.sin(ang) * dist)
            for l in f.loops: l[colL] = (*cc, 1)
    me = bpy.data.meshes.new('cloth'); bm.normal_update(); bm.to_mesh(me); bm.free(); cl = bpy.data.objects.new('cloth', me); bpy.context.scene.collection.objects.link(cl); cl.data.materials.append(vcm())
    sd = cl.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.003 * s; apply_all(cl)
    for p_ in cl.data.polygons: p_.use_smooth = True
    P.append(cl)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.06 * s, minor_radius=0.004 * s, location=(0, 0, 0.178 * s)); t = bpy.context.object; paint(t, mat('twine', (0.82, 0.68, 0.45))); P.append(t)
    for sx in (-1, 1): P.append(paint(sphere((sx * 0.013 * s, -0.062 * s, 0.178 * s), 0.011 * s, (1.3, 0.5, 0.75), 1), mat('twine', (0.82, 0.68, 0.45))))
    # étiquette ovale avec une goutte de miel
    lab = lathe('label', [(0.0765 * s, 0.055 * s), (0.0765 * s, 0.11 * s)], 32, color=(0.98, 0.94, 0.84), cap_top=False, cap_bot=False)
    bm = bmesh.new(); bm.from_mesh(lab.data); kill = [f for f in bm.faces if f.calc_center_median().y > -0.035 * s]; bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(lab.data); bm.free(); P.append(lab)
    P.append(paint(sphere((0, -0.078 * s, 0.08 * s), 0.012 * s, (0.75, 0.3, 1.1), 2), hon))
    for o in P: o.location = (o.location.x + x, o.location.y + y, o.location.z + z)
    return P

# ---------------------------------------------------------------- étal de miel (référence : auvent arrondi rayé blanc/jaune, planches bicolores, pot, rayon, panneau MIEL FRAIS)
def stall2():
    P = []; frame = mat('stf', (0.42, 0.28, 0.18), 0.7); top = mat('stt', (0.55, 0.38, 0.24), 0.6)
    W, D = 1.4, 0.62
    for x in (-W / 2, W / 2):
        for y in (-D / 2, D / 2): P.append(box((x, y, 0.95), (0.07, 0.07, 1.9), frame, 0.01))
    cols = [(0.98, 0.95, 0.86), (0.96, 0.8, 0.38), (0.78, 0.55, 0.32)]
    nP = 12
    for k in range(nP):
        cm = mat('pl%d' % (k % 3), cols[k % 3], 0.8); P.append(box((-W / 2 + 0.06 + (k + 0.5) * (W - 0.12) / nP, -D / 2 + 0.01, 0.42), ((W - 0.12) / nP - 0.006, 0.03, 0.8), cm, 0.006))
    P.append(box((0, 0, 0.42), (W - 0.06, D - 0.06, 0.8), mat('stin', (0.5, 0.34, 0.22)), 0.01))
    P.append(box((0, 0, 0.85), (W + 0.1, D + 0.12, 0.06), top, 0.014))
    P.append(box((0, D / 2 - 0.08, 1.25), (W - 0.06, 0.18, 0.03), top, 0.008))
    # auvent bombé rayé blanc / jaune, bord arrondi devant
    bm = bmesh.new(); col = bm.loops.layers.color.new('Col'); NS, NA = 10, 10; vs = {}
    for i in range(NS + 1):
        for j in range(NA + 1):
            u = i / NS; v = j / NA
            x = (u - 0.5) * (W + 0.24); ang = v * math.pi * 0.62
            y = D / 2 + 0.08 - (D + 0.3) * math.sin(ang) / math.sin(math.pi * 0.62); z = 1.95 + 0.22 * math.cos(ang) - 0.1 * v
            if v > 0.86: z -= (v - 0.86) * 1.4
            vs[i, j] = bm.verts.new((x, y, z))
    for i in range(NS):
        for j in range(NA):
            f = bm.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
            c = (1, 0.98, 0.94) if i % 2 == 0 else (0.98, 0.82, 0.28)
            for l in f.loops: l[col] = (*c, 1)
    me = bpy.data.meshes.new('awning'); bm.normal_update(); bm.to_mesh(me); bm.free(); aw = bpy.data.objects.new('awning', me); bpy.context.scene.collection.objects.link(aw)
    sd = aw.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.02; apply_all(aw); aw.data.materials.append(vcm())
    for p_ in aw.data.polygons: p_.use_smooth = True
    P.append(aw)
    # sur le comptoir : grand pot de miel, rayon de miel, petits pots
    P += honey_pot((0.32, 0.05, 0.88), 0.95)
    rc = []; hon = mat('honey', (0.98, 0.62, 0.1), 0.2, emit=0.1); fr = mat('cellf', (0.78, 0.6, 0.2), 0.5)
    for (x, z) in [(0, 0), (-0.05, 0.04), (0.05, 0.04), (-0.05, -0.04), (0.05, -0.04), (0, 0.08), (0, -0.08)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.03, depth=0.05, location=(-0.32 + x, 0.02, 1.0 + z), rotation=(math.pi / 2, 0, math.pi / 6)); c = bpy.context.object; paint(c, fr); P.append(c)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.024, depth=0.051, location=(-0.32 + x, 0.02, 1.0 + z), rotation=(math.pi / 2, 0, math.pi / 6)); d = bpy.context.object; paint(d, hon); P.append(d)
    for (x, l) in [(-0.45, (0.86, 0.18, 0.2)), (-0.2, (0.3, 0.5, 0.85)), (0.05, (0.3, 0.62, 0.32)), (0.3, (0.86, 0.18, 0.2)), (0.5, (0.3, 0.5, 0.85))]:
        P += jar2((x, D / 2 - 0.08, 1.265), 0.85, l)
    # chevalet + panneau « MIEL FRAIS » (lettres en relief) à droite
    ex = W / 2 + 0.45
    for (a, b) in [((ex - 0.18, -0.05, 0), (ex - 0.1, 0.02, 1.0)), ((ex + 0.18, -0.05, 0), (ex + 0.1, 0.02, 1.0)), ((ex, 0.3, 0), (ex, 0.06, 0.95))]:
        P.append(paint(cyl(a, b, 0.015, 0.015, 8), mat('easel', (0.85, 0.66, 0.42))))
    P.append(box((ex, -0.02, 0.75), (0.48, 0.03, 0.46), mat('board', (0.98, 0.95, 0.86)), 0.01))
    P.append(box((ex, -0.035, 0.75), (0.44, 0.005, 0.42), mat('boardb', (0.92, 0.78, 0.4)), 0.002))
    P.append(box((ex, -0.04, 0.75), (0.4, 0.005, 0.38), mat('board', (0.98, 0.95, 0.86)), 0.002))
    try:
        bpy.ops.object.text_add(location=(ex, -0.045, 0.79), rotation=(math.pi / 2, 0, 0)); t = bpy.context.object; t.data.body = 'MIEL'; t.data.align_x = 'CENTER'; t.data.size = 0.11; t.data.extrude = 0.004
        bpy.ops.object.convert(target='MESH'); paint(t, mat('ink', (0.45, 0.3, 0.16))); P.append(t)
        bpy.ops.object.text_add(location=(ex, -0.045, 0.67), rotation=(math.pi / 2, 0, 0)); t = bpy.context.object; t.data.body = 'FRAIS'; t.data.align_x = 'CENTER'; t.data.size = 0.09; t.data.extrude = 0.004
        bpy.ops.object.convert(target='MESH'); paint(t, mat('ink', (0.45, 0.3, 0.16))); P.append(t)
    except Exception as e: print('texte', e)
    P.append(paint(sphere((ex - 0.14, -0.045, 0.61), 0.02, (1, 0.4, 1), 2), mat('honey', (0.98, 0.62, 0.1), 0.2, emit=0.1)))
    return group('ST_miel', P)

def fossil_stone():
    """fossile à déterrer : galet bleu à facettes, spirale blanche en relief, deux étoiles blanches"""
    P = []; rnd = random.Random(7)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.2, location=(0, 0, 0.13)); st = bpy.context.object
    bm = bmesh.new(); bm.from_mesh(st.data)
    for v in bm.verts: v.co *= 0.9 + rnd.random() * 0.2; v.co.z *= 0.72
    bm.to_mesh(st.data); bm.free(); st.scale = (1.0, 1.0, 1.0); paint(st, mat('fstone', (0.16, 0.3, 0.78), 0.5)); P.append(st)
    for p_ in st.data.polygons: p_.use_smooth = False
    pts = []
    for k in range(60):
        t = k / 59; a = t * 2.6 * math.pi; r = 0.015 + 0.1 * t
        pts.append(Vector((math.cos(a) * r, math.sin(a) * r - 0.01, 0.255 - 0.06 * t ** 2)))
    for a_, b_ in zip(pts, pts[1:]):
        k = pts.index(a_); rr = 0.012 + 0.028 * (k / 59)
        P.append(paint(cyl(a_, b_, rr, rr, 10), mat('fwhite', (0.97, 0.97, 0.95), 0.4)))
        P.append(paint(sphere(b_, rr, sub=1), mat('fwhite', (0.97, 0.97, 0.95), 0.4)))
    for (x, z, r) in [(0.06, 0.1, 0.035), (0.13, 0.08, 0.05)]:
        bm = bmesh.new(); c = bm.verts.new((0, 0, 0)); ring = []
        for k in range(10):
            a = k / 10 * 2 * math.pi + math.pi / 2; rr = r if k % 2 == 0 else r * 0.45; ring.append(bm.verts.new((math.cos(a) * rr, 0, math.sin(a) * rr)))
        for k in range(10): bm.faces.new((c, ring[k], ring[(k + 1) % 10]))
        me = bpy.data.meshes.new('star'); bm.to_mesh(me); bm.free(); so = bpy.data.objects.new('star', me); bpy.context.scene.collection.objects.link(so)
        so.location = (x, -0.178, z); sd = so.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.01; apply_all(so); paint(so, mat('fwhite', (0.97, 0.97, 0.95), 0.4)); P.append(so)
    return group('IT_fossile_inconnu', P)

if __name__ == '__main__':
    reset()
    hive2('HV_bois', mat('hw', (0.9, 0.82, 0.66), 0.8), mat('hw', (0.9, 0.82, 0.66), 0.8), mat('hv', (0.22, 0.18, 0.15), 0.9))
    hive2('HV_bleu', mat('hbl', (0.4, 0.55, 0.78), 0.7), mat('hwr', (0.82, 0.74, 0.6), 0.8), mat('hv', (0.22, 0.18, 0.15), 0.9))
    hive2('HV_noyer', mat('hn', (0.5, 0.33, 0.2), 0.7), mat('hnr', (0.38, 0.25, 0.16), 0.8), mat('hv', (0.22, 0.18, 0.15), 0.9))
    hive2('HV_vert', mat('hg', (0.55, 0.78, 0.62), 0.7), mat('hwr', (0.82, 0.74, 0.6), 0.8), mat('hv', (0.22, 0.18, 0.15), 0.9))
    hive2('HV_rose', mat('hp', (0.95, 0.66, 0.72), 0.7), mat('hwr', (0.82, 0.74, 0.6), 0.8), mat('hv', (0.22, 0.18, 0.15), 0.9))
    hive2('HV_jaune', mat('hy', (0.98, 0.84, 0.42), 0.7), mat('hwr', (0.82, 0.74, 0.6), 0.8), mat('hv', (0.22, 0.18, 0.15), 0.9))
    stall2(); barrel(); honey_pot((0, 0, 0), 1.0, 'PT_miel'); group('IT_miel', jar2((0, 0, 0), 1.6)); wild_comb2(); fossil_stone(); money_bag('F_poufs'); money_bag('IT_sac_poufs')
    # abeille (pour voler autour des ruches)
    b = [paint(sphere((0, 0, 0), 0.03, (1.35, 1, 1), 2), mat('beeY', (0.98, 0.78, 0.15)))]
    for x in (-0.012, 0.014): b.append(paint(sphere((x, 0, 0), 0.031, (0.25, 1.02, 1.02), 2), mat('beeK', (0.12, 0.1, 0.08))))
    b.append(paint(sphere((0.042, 0, 0.005), 0.02, sub=2), mat('beeK', (0.12, 0.1, 0.08))))
    for sy in (-1, 1): b.append(paint(sphere((0, sy * 0.025, 0.03), 0.022, (0.6, 1, 0.25), 2), mat('wing', (0.92, 0.97, 1.0), 0.1, alpha=0.6)))
    group('BEE', b)
    sel([o for o in bpy.data.objects])
    try: bpy.ops.export_scene.gltf(filepath=OUT + 'bees.glb', export_format='GLB', use_selection=True, export_apply=True, export_vertex_color='MATERIAL')
    except TypeError: bpy.ops.export_scene.gltf(filepath=OUT + 'bees.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('roots', [o.name for o in bpy.data.objects if o.parent is None])
