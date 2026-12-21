"""Déco de jardin en vraie 3D, d'après la planche « Décorations d'extérieur » de l'utilisatrice.
Échelle : 1 unité = 1 case ; un personnage mesure ~1,1. Parties animées nommées : lamp (lumière), water / jet (eau),
sway (fleurs au vent), flame (feu). Sortie : out/garden.glb (G_*)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
from blib import *
from bees import mat, box, slab, paint
from bees2 import lathe

OUT = '/home/claude/blender/out/'

def obj_group(name, parts_by_role):
    """parts_by_role : {'' : [...objets fixes], 'lamp': [...], 'water': [...], ...} → un nœud racine + un maillage par rôle"""
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root)
    for role, parts in parts_by_role.items():
        parts = [p for p in parts if p]
        if not parts: continue
        for p in parts: sel([p]); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        sel(parts); bpy.ops.object.join(); o = bpy.context.object; o.name = (role or 'body') + '_' + name; o.parent = root
    return root

def C(*c): return mat('c%s' % '_'.join('%.2f' % x for x in c), c, 0.6)
IRON = lambda: mat('iron', (0.14, 0.14, 0.15), 0.45, 0.6)
def scroll(x, y, z, r, axis='y', m=None, th=0.018):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=th, location=(x, y, z), rotation=(math.pi / 2, 0, 0) if axis == 'y' else (0, math.pi / 2, 0)); return paint(bpy.context.object, m or IRON())

# ------------------------------------------------------------------ bancs et tables
def bench_iron(name, col):
    P = []; m = mat(name + 'm', col, 0.4, 0.5)
    for k in range(5): P.append(box((0, -0.16 + k * 0.075, 0.44), (1.5, 0.05, 0.03), m, 0.008))
    for k in range(4): o = box((0, 0.2, 0.6 + k * 0.1), (1.5, 0.025, 0.05), m, 0.006); P.append(o)
    for sx in (-0.7, 0.7):
        P += [box((sx, -0.15, 0.22), (0.04, 0.04, 0.44), m, 0.005), box((sx, 0.2, 0.42), (0.04, 0.04, 0.84), m, 0.005), box((sx, 0.02, 0.62), (0.04, 0.4, 0.035), m, 0.005)]
        P.append(scroll(sx, -0.1, 0.62, 0.07, 'x', m)); P.append(scroll(sx, -0.15, 0.1, 0.06, 'x', m))
    for k in range(5): P.append(scroll(-0.5 + k * 0.25, 0.2, 0.83, 0.09, 'y', m, 0.012))   # dossier en volutes
    return obj_group(name, {'': P})

def bench_log():
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.24, depth=1.5, location=(0, 0, 0.24), rotation=(0, math.pi / 2, 0)); lg = paint(bpy.context.object, C(0.46, 0.3, 0.18))
    P = [lg]
    for sx in (-0.75, 0.75):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.22, depth=0.02, location=(sx, 0, 0.24), rotation=(0, math.pi / 2, 0)); P.append(paint(bpy.context.object, C(0.82, 0.66, 0.44)))
    return obj_group('G_banc_rondin', {'': P})

def bench_stone():
    P = [paint(sphere((0, 0, 0.42), 1, (0.75, 0.24, 0.07), 3), C(0.62, 0.62, 0.6))]
    for sx in (-0.45, 0.45): P.append(paint(cyl((sx, 0, 0), (sx, 0, 0.38), 0.15, 0.13, 16), C(0.56, 0.56, 0.54)))
    return obj_group('G_banc_pierre', {'': P})

def picnic(name, wood, frame=None):
    P = []; w = C(*wood); f = C(*(frame or tuple(v * 0.75 for v in wood)))
    for k in range(5): P.append(box((0, -0.32 + k * 0.16, 0.74), (1.9, 0.14, 0.05), w, 0.01))
    for sy in (-0.62, 0.62):
        for k in range(2): P.append(box((0, sy + (k - 0.5) * 0.14, 0.44), (1.9, 0.13, 0.045), w, 0.01))
    for sx in (-0.7, 0.7):
        for sy in (-1, 1): o = box((sx, sy * 0.3, 0.37), (0.07, 0.07, 0.86), f, 0.008); o.rotation_euler = (sy * 0.55, 0, 0); P.append(o)
        P.append(box((sx, 0, 0.42), (0.07, 1.4, 0.06), f, 0.008))
    return obj_group(name, {'': P})

def table_ironwood():
    P = [box((0, 0, 0.74), (1.8, 1.1, 0.07), C(0.5, 0.34, 0.2), 0.01)]
    for k in range(6): P.append(box((-0.75 + k * 0.3, 0, 0.778), (0.02, 1.1, 0.006), C(0.38, 0.25, 0.15), 0))
    for sx in (-0.85, 0.85):
        for sy in (-0.5, 0.5): P.append(box((sx, sy, 0.37), (0.05, 0.05, 0.74), IRON(), 0.005))
        P.append(box((sx, 0, 0.1), (0.05, 1.0, 0.05), IRON(), 0.005))
    return obj_group('G_table_bois_fer', {'': P})

# ------------------------------------------------------------------ luminaires
def street_lamp(name, col):
    m = mat(name + 'm', col, 0.35, 0.5); P = []
    P.append(paint(lathe('base', [(0.16, 0), (0.16, 0.08), (0.1, 0.12), (0.07, 0.3), (0.045, 0.34)], 16, cap_top=False), m))
    P.append(paint(cyl((0, 0, 0.3), (0, 0, 2.05), 0.04, 0.035, 12), m))
    for z in (0.7, 1.6): P.append(paint(lathe('ring', [(0.05, z), (0.07, z + 0.03), (0.05, z + 0.06)], 16, cap_top=False, cap_bot=False), m))
    P.append(paint(lathe('cage', [(0.08, 2.05), (0.15, 2.12), (0.15, 2.16), (0.12, 2.16)], 6, cap_top=False), m))
    for k in range(6):
        a = k / 6 * 2 * math.pi + math.pi / 6; P.append(paint(cyl((math.cos(a) * 0.15, math.sin(a) * 0.15, 2.16), (math.cos(a) * 0.19, math.sin(a) * 0.19, 2.5), 0.012, 0.012, 6), m))
    P.append(paint(lathe('roof', [(0.24, 2.5), (0.2, 2.56), (0.06, 2.68), (0.0, 2.74)], 6, cap_top=False), m))
    P.append(paint(sphere((0, 0, 2.78), 0.04, sub=1), m))
    glass = lathe('glass', [(0.15, 2.16), (0.19, 2.5)], 6, m=mat('lampglass', (1.0, 0.92, 0.7), 0.2, emit=2.5), cap_top=True, cap_bot=True)
    return obj_group(name, {'': P, 'lamp': [glass]})

def stone_lantern(name, col):
    m = C(*col); P = []
    P.append(paint(lathe('b', [(0.24, 0), (0.24, 0.1), (0.18, 0.14), (0.12, 0.2), (0.1, 0.62), (0.16, 0.66), (0.22, 0.72), (0.22, 0.78)], 6, cap_top=True), m))
    P.append(box((0, 0, 0.98), (0.34, 0.34, 0.4), m, 0.02))
    P.append(paint(lathe('roof', [(0.38, 1.18), (0.36, 1.24), (0.14, 1.38), (0.06, 1.44), (0.08, 1.5), (0.0, 1.56)], 6, cap_bot=True), m))
    light = box((0, -0.175, 0.98), (0.16, 0.02, 0.2), mat('lanternglow', (1.0, 0.85, 0.5), 0.3, emit=2.2), 0.003)
    light2 = box((-0.175, 0, 0.98), (0.02, 0.16, 0.2), mat('lanternglow', (1.0, 0.85, 0.5), 0.3, emit=2.2), 0.003)
    if 'mousse' in name:
        for k in range(10): P.append(paint(sphere((math.cos(k) * 0.2, math.sin(k * 1.3) * 0.2, 0.7 + (k % 3) * 0.3), 0.07, (1, 1, 0.5), 1), C(0.36, 0.5, 0.26)))
    return obj_group(name, {'': P, 'lamp': [light, light2]})

# ------------------------------------------------------------------ fontaines (eau animée)
def fountain(name, tiers):
    P = []; W = []; J = []; st = C(0.9, 0.88, 0.84); stD = C(0.78, 0.76, 0.72); water = mat('water', (0.55, 0.8, 0.95), 0.05, alpha=0.75)
    P.append(paint(lathe('basin', [(1.15, 0), (1.25, 0.05), (1.25, 0.42), (1.15, 0.48), (1.05, 0.48), (1.05, 0.12)], 40, cap_top=False), st))
    W.append(paint(lathe('pool', [(1.06, 0.36), (0.0, 0.36)], 40, cap_top=False, cap_bot=False), water))
    if tiers >= 2:
        P.append(paint(lathe('col', [(0.22, 0.1), (0.16, 0.3), (0.12, 0.9), (0.16, 1.0)], 24, cap_top=False), stD))
        P.append(paint(lathe('bowl', [(0.12, 0.95), (0.55, 1.05), (0.62, 1.15), (0.55, 1.15), (0.1, 1.08)], 32, cap_top=False), st))
        W.append(paint(lathe('pool2', [(0.54, 1.12), (0.0, 1.12)], 32, cap_top=False, cap_bot=False), water))
    if tiers >= 3:
        P.append(paint(lathe('col2', [(0.1, 1.1), (0.08, 1.6)], 16, cap_top=False), stD))
        P.append(paint(lathe('bowl2', [(0.08, 1.55), (0.3, 1.62), (0.34, 1.7), (0.3, 1.7), (0.06, 1.64)], 24, cap_top=False), st))
        W.append(paint(lathe('pool3', [(0.29, 1.67), (0.0, 1.67)], 24, cap_top=False, cap_bot=False), water))
    top = 1.7 if tiers >= 3 else 1.15 if tiers >= 2 else 0.4
    J.append(paint(lathe('jet', [(0.05, top), (0.03, top + 0.35), (0.0, top + 0.42)], 12, cap_top=False), mat('jet', (0.9, 0.97, 1.0), 0.05, alpha=0.6)))
    # nappes qui tombent d'une vasque à l'autre
    if tiers >= 2: J.append(paint(lathe('fall', [(0.62, 1.15), (0.7, 0.8), (0.78, 0.42)], 32, cap_top=False, cap_bot=False), mat('fall', (0.85, 0.95, 1.0), 0.05, alpha=0.35)))
    return obj_group(name, {'': P, 'water': W, 'jet': J})

def fountain_rock():
    P = []; W = []; st = C(0.6, 0.6, 0.58)
    P.append(paint(lathe('basin', [(1.2, 0), (1.3, 0.1), (1.25, 0.38), (1.1, 0.42), (1.0, 0.1)], 14, cap_top=False), st))
    for k in range(5): P.append(paint(sphere((math.cos(k * 1.3) * 0.3, math.sin(k * 1.3) * 0.3 + 0.2, 0.4 + k * 0.15), 0.32 - k * 0.04, (1.1, 0.9, 0.8), 1), st))
    W.append(paint(lathe('pool', [(1.02, 0.3), (0.0, 0.3)], 32, cap_top=False, cap_bot=False), mat('water', (0.55, 0.8, 0.95), 0.05, alpha=0.75)))
    J = [paint(lathe('fall', [(0.12, 1.05), (0.2, 0.7), (0.28, 0.32)], 12, cap_top=False, cap_bot=False), mat('fall', (0.85, 0.95, 1.0), 0.05, alpha=0.45))]
    for o in J: o.location.y -= 0.15
    return obj_group('G_fontaine_rocher', {'': P, 'water': W, 'jet': J})

# ------------------------------------------------------------------ clôtures, murets, haie, arche
def fence_lattice(name, col):
    m = C(*col); P = [box((-0.45, 0, 0.5), (0.08, 0.08, 1.0), m, 0.01), box((0.45, 0, 0.5), (0.08, 0.08, 1.0), m, 0.01), box((0, 0, 0.95), (1.0, 0.06, 0.06), m, 0.01), box((0, 0, 0.12), (1.0, 0.06, 0.06), m, 0.01)]
    x0, x1, z0, z1 = -0.42, 0.42, 0.15, 0.92
    for s_ in (-1, 1):
        for k in range(-8, 9):
            c = k * 0.15; pts = []   # droite z = s_*x + c, découpée au cadre
            for x in (x0, x1): z = s_ * x + c + 0.53;   pts.append((x, z))
            for z in (z0, z1): x = (z - 0.53 - c) * s_; pts.append((x, z))
            pts = [(x, z) for (x, z) in pts if x0 - 1e-6 <= x <= x1 + 1e-6 and z0 - 1e-6 <= z <= z1 + 1e-6]
            if len(pts) < 2: continue
            pts.sort(); (xa, za), (xb, zb) = pts[0], pts[-1]
            if math.hypot(xb - xa, zb - za) < 0.05: continue
            P.append(paint(cyl((xa, 0, za), (xb, 0, zb), 0.014, 0.014, 4), m))
    # on coupe ce qui dépasse en retaillant les lattes à l'intérieur du cadre (bisect)
    return obj_group(name, {'': P})

def fence_country():
    m = C(0.85, 0.6, 0.35); P = []
    for k in range(4): x = -0.36 + k * 0.24; P.append(box((x, 0, 0.42), (0.16, 0.04, 0.84), m, 0.012)); P.append(paint(sphere((x, 0, 0.84), 1, (0.08, 0.02, 0.06), 2), m))
    for z in (0.25, 0.62): P.append(box((0, 0.04, z), (1.0, 0.03, 0.08), C(0.72, 0.5, 0.28), 0.008))
    return obj_group('G_cloture_campagne', {'': P})

def fence_iron(name, arches):
    m = IRON(); P = [box((-0.47, 0, 0.5), (0.06, 0.06, 1.0), m, 0.005), box((0.47, 0, 0.5), (0.06, 0.06, 1.0), m, 0.005), box((0, 0, 0.92), (1.0, 0.03, 0.03), m, 0.004), box((0, 0, 0.12), (1.0, 0.03, 0.03), m, 0.004)]
    for k in range(7): P.append(box((-0.39 + k * 0.13, 0, 0.5), (0.018, 0.018, 0.8), m, 0))
    if arches:
        for k in range(4): P.append(scroll(-0.33 + k * 0.22, 0, 0.7, 0.1, 'y', m, 0.012))
    return obj_group(name, {'': P})

def wall_brick():
    P = []; rnd = random.Random(2)
    for r in range(8):
        for k in range(5):
            x = -0.4 + k * 0.2 + (0.1 if r % 2 else 0)
            if x > 0.45: continue
            c = (0.72 + rnd.random() * 0.08, 0.36 + rnd.random() * 0.05, 0.24); P.append(box((x, 0, 0.05 + r * 0.1), (0.19 if abs(x) < 0.4 else 0.1, 0.22, 0.09), C(*[round(v, 2) for v in c]), 0.008))
    P.append(box((0, 0, 0.0 + 8 * 0.1), (1.02, 0.26, 0.06), C(0.66, 0.36, 0.26), 0.01))
    P.append(box((0, 0, 0.4), (0.98, 0.18, 0.78), C(0.85, 0.8, 0.72), 0))   # mortier
    return obj_group('G_muret_briques', {'': P})

def wall_stone():
    P = [box((0, 0, 0.35), (1.0, 0.3, 0.7), C(0.6, 0.62, 0.62), 0.03)]; rnd = random.Random(5)
    for r in range(3):
        for k in range(4): P.append(paint(sphere((-0.38 + k * 0.25 + (r % 2) * 0.12 - 0.06, -0.14, 0.12 + r * 0.22), 1, (0.12, 0.05, 0.1), 2), C(0.5 + rnd.random() * 0.1, 0.52 + rnd.random() * 0.1, 0.52)))
    P.append(box((0, 0, 0.73), (1.04, 0.34, 0.07), C(0.56, 0.58, 0.58), 0.02))
    return obj_group('G_muret_pierre', {'': P})

def hedge():
    leaves = []; rnd = random.Random(3)
    base = box((0, 0, 0.42), (1.0, 0.55, 0.84), C(0.24, 0.5, 0.2), 0.12)
    for k in range(70):
        x, y, z = rnd.uniform(-0.48, 0.48), rnd.choice([-0.28, 0.28]) if rnd.random() < 0.7 else rnd.uniform(-0.26, 0.26), rnd.uniform(0.1, 0.86) if rnd.random() < 0.75 else 0.86
        leaves.append(paint(sphere((x, y, z), 0.11, (1, 0.6 if abs(y) > 0.2 else 1, 0.8), 1), C(0.36 + rnd.random() * 0.1, 0.66 + rnd.random() * 0.1, 0.3)))
    return obj_group('G_haie', {'': [base], 'sway': leaves})

def archway():
    P = []; rnd = random.Random(4); st = C(0.86, 0.8, 0.68)
    for sx in (-1, 1):
        for k in range(8): P.append(box((sx * 0.62, 0, 0.1 + k * 0.2), (0.3 + rnd.random() * 0.06, 0.34, 0.19), st, 0.025))
    for k in range(11):   # voussoirs : chaque bloc est un secteur de couronne construit à la main
        a0, a1 = math.pi * k / 11 + 0.01, math.pi * (k + 1) / 11 - 0.01; bm = bmesh.new(); vs = []
        for (a, r) in [(a0, 0.48), (a1, 0.48), (a1, 0.78), (a0, 0.78)]:
            for y in (-0.17, 0.17): vs.append(bm.verts.new((math.cos(a) * r, y, 1.7 + math.sin(a) * r)))
        bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('vs'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('vs', me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(st); P.append(o)
    vine = [paint(sphere((math.cos(math.pi * k / 9) * 0.66, -0.2, 1.7 + math.sin(math.pi * k / 9) * 0.66), 0.08, (1, 0.6, 1), 1), C(0.36, 0.56, 0.26)) for k in range(10)]
    return obj_group('G_arche_pierre', {'': P, 'sway': vine})

def rope_fence():
    m = C(0.55, 0.4, 0.24); P = [paint(cyl((x, 0, 0), (x, 0, 0.8), 0.05, 0.05, 10), m) for x in (-0.45, 0.45)]
    for x in (-0.45, 0.45): P.append(paint(sphere((x, 0, 0.82), 0.06, sub=2), m))
    pts = [Vector((-0.45 + t / 10 * 0.9, 0, 0.72 - 0.15 * math.sin(math.pi * t / 10))) for t in range(11)]
    for a, b in zip(pts, pts[1:]): P.append(paint(cyl(a, b, 0.02, 0.02, 6), C(0.85, 0.72, 0.5)))
    return obj_group('G_corde', {'': P})

# ------------------------------------------------------------------ plantes et déco
def flower_bed(name, cols, frame=(0.5, 0.33, 0.2)):
    P = [box((0, 0, 0.14), (1.0, 1.0, 0.28), C(*frame), 0.02), box((0, 0, 0.27), (0.9, 0.9, 0.02), C(0.34, 0.22, 0.14), 0)]
    S = []; rnd = random.Random(len(name))
    for k in range(26):
        x, y = rnd.uniform(-0.38, 0.38), rnd.uniform(-0.38, 0.38); c = cols[k % len(cols)]
        S.append(paint(sphere((x, y, 0.34), 0.07, (1, 1, 0.7), 1), C(0.3, 0.58, 0.26)))
        S.append(paint(cyl((x, y, 0.28), (x, y, 0.42), 0.008, 0.008, 4), C(0.3, 0.58, 0.26)))
        for q in range(5): a = q / 5 * 2 * math.pi; S.append(paint(sphere((x + math.cos(a) * 0.035, y + math.sin(a) * 0.035, 0.44), 0.03, (1, 1, 0.4), 1), C(*c)))
        S.append(paint(sphere((x, y, 0.45), 0.018, sub=1), C(0.98, 0.82, 0.2)))
    return obj_group(name, {'': P, 'sway': S})

def planter_brick():
    P = [box((0, 0, 0.22), (1.0, 0.45, 0.44), C(0.72, 0.38, 0.26), 0.02), box((0, 0, 0.45), (1.04, 0.49, 0.04), C(0.66, 0.34, 0.24), 0.01)]
    S = []; rnd = random.Random(9)
    for k in range(14):
        x, y = rnd.uniform(-0.42, 0.42), rnd.uniform(-0.15, 0.15); S.append(paint(sphere((x, y, 0.52), 0.08, (1, 1, 0.8), 1), C(0.32, 0.6, 0.28)))
        S.append(paint(sphere((x, y, 0.6), 0.05, (1, 1, 0.5), 1), C(*[(1.0, 0.92, 0.3), (1.0, 1.0, 1.0), (1.0, 0.7, 0.2)][k % 3])))
    return obj_group('G_jardiniere_briques', {'': P, 'sway': S})

def wheelbarrow():
    g = C(0.2, 0.42, 0.24); P = []
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.45, -0.3, 0.35), (0.35, -0.3, 0.35), (0.35, 0.3, 0.35), (-0.45, 0.3, 0.35), (-0.55, -0.38, 0.62), (0.55, -0.38, 0.62), (0.55, 0.38, 0.62), (-0.55, 0.38, 0.62)]]
    bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('tub'); bm.to_mesh(me); bm.free(); tub = bpy.data.objects.new('tub', me); bpy.context.scene.collection.objects.link(tub); tub.data.materials.append(g); P.append(tub)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.17, minor_radius=0.05, location=(0.62, 0, 0.2), rotation=(math.pi / 2, 0, 0)); P.append(paint(bpy.context.object, C(0.15, 0.15, 0.15)))
    for sy in (-0.25, 0.25): P.append(paint(cyl((0.55, sy * 0.5, 0.25), (-0.9, sy, 0.62), 0.025, 0.025, 8), C(0.55, 0.38, 0.22))); P.append(paint(cyl((-0.3, sy, 0.35), (-0.32, sy, 0.0), 0.02, 0.02, 6), g))
    S = []; rnd = random.Random(7)
    for k in range(16): S.append(paint(sphere((rnd.uniform(-0.35, 0.35), rnd.uniform(-0.25, 0.25), 0.66), 0.08, (1, 1, 0.7), 1), C(*[(1.0, 0.5, 0.55), (1.0, 0.85, 0.3), (0.95, 0.95, 0.95), (0.6, 0.5, 0.9), (0.36, 0.62, 0.3)][k % 5])))
    return obj_group('G_brouette', {'': P, 'sway': S})

def gnome(name, hat, shirt):
    P = []
    P.append(paint(sphere((0, 0, 0.2), 1, (0.14, 0.12, 0.2), 2), C(*shirt)))
    P.append(paint(sphere((0, 0, 0.42), 0.11, sub=2), C(0.98, 0.8, 0.68)))
    P.append(paint(sphere((0, -0.1, 0.42), 0.035, sub=2), C(0.95, 0.6, 0.55)))
    P.append(paint(sphere((0, -0.06, 0.32), 1, (0.1, 0.06, 0.12), 2), C(0.97, 0.97, 0.95)))   # barbe
    P.append(paint(cyl((0, 0, 0.48), (0.03, 0.02, 0.82), 0.12, 0.0, 16), C(*hat)))
    for sx in (-1, 1): P.append(paint(sphere((sx * 0.06, -0.03, 0.03), 1, (0.05, 0.08, 0.03), 2), C(0.4, 0.25, 0.15)))
    for sx in (-1, 1): P.append(paint(sphere((sx * 0.035, -0.095, 0.45), 0.012, sub=1), C(0.1, 0.1, 0.1)))
    return obj_group(name, {'': P})

def flamingo(name, col):
    P = []; m = C(*col)
    P.append(paint(sphere((0, 0, 0.62), 1, (0.12, 0.2, 0.12), 2), m))
    pts = [Vector((0, -0.15, 0.66)), Vector((0, -0.22, 0.85)), Vector((0, -0.15, 1.0)), Vector((0, -0.2, 1.08))]
    for a, b in zip(pts, pts[1:]): P.append(paint(cyl(a, b, 0.03, 0.03, 8), m))
    P.append(paint(sphere((0, -0.22, 1.1), 0.05, sub=2), m)); P.append(paint(cyl((0, -0.26, 1.1), (0, -0.33, 1.04), 0.022, 0.012, 8), C(0.15, 0.15, 0.15)))
    for sx in (-0.03, 0.03): P.append(paint(cyl((sx, 0, 0.55), (sx, 0, 0.0), 0.01, 0.01, 6), C(0.25, 0.25, 0.25)))
    return obj_group(name, {'': P})

# ------------------------------------------------------------------ camping et loisirs
def campfire():
    P = []
    for k in range(8): a = k / 8 * 2 * math.pi; P.append(paint(sphere((math.cos(a) * 0.32, math.sin(a) * 0.32, 0.06), 0.08, (1, 1, 0.7), 1), C(0.55, 0.55, 0.55)))
    for k in range(4): a = k / 4 * math.pi; o = cyl((math.cos(a) * 0.22, math.sin(a) * 0.22, 0.04), (-math.cos(a) * 0.22, -math.sin(a) * 0.22, 0.12), 0.05, 0.05, 8); P.append(paint(o, C(0.45, 0.28, 0.16)))
    F = [paint(cyl((0, 0, 0.1), (0, 0, 0.55), 0.14, 0.0, 10), mat('flameO', (1.0, 0.5, 0.1), 0.5, emit=2.0)), paint(cyl((0, 0, 0.1), (0, 0, 0.38), 0.08, 0.0, 10), mat('flameY', (1.0, 0.85, 0.3), 0.5, emit=2.5))]
    return obj_group('G_feu_de_camp', {'': P, 'flame': F})

def tent(name, col, col2):
    P = []; m = C(*col)
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.7, -0.75, 0), (0.7, -0.75, 0), (0, -0.75, 1.25), (-0.7, 0.75, 0), (0.7, 0.75, 0), (0, 0.75, 1.25)]]
    bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('tent'); bm.to_mesh(me); bm.free(); t = bpy.data.objects.new('tent', me); bpy.context.scene.collection.objects.link(t); t.data.materials.append(m); P.append(t)
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.32, -0.76, 0), (0.32, -0.76, 0), (0, -0.76, 0.75)]]; bm.faces.new(vs); me = bpy.data.meshes.new('door'); bm.to_mesh(me); bm.free()
    d = bpy.data.objects.new('door', me); bpy.context.scene.collection.objects.link(d); d.data.materials.append(C(0.2, 0.18, 0.2)); P.append(d)
    P.append(paint(cyl((0, -0.85, 1.25), (0, 0.85, 1.25), 0.025, 0.025, 8), C(*col2)))
    for (x, y, c) in [(-0.2, -0.55, (0.6, 0.55, 0.85)), (0.15, -0.6, (0.9, 0.85, 0.5))]: P.append(paint(sphere((x, y, 0.1), 1, (0.14, 0.1, 0.08), 2), C(*c)))
    return obj_group(name, {'': P})

def bbq(name, col):
    P = []; m = mat(name + 'm', col, 0.35, 0.3)
    P.append(paint(sphere((0, 0, 0.75), 1, (0.32, 0.32, 0.22), 3), m))
    P.append(paint(lathe('lid', [(0.33, 0.78), (0.3, 0.92), (0.2, 1.02), (0.0, 1.05)], 24, cap_top=False), m)); P[-1].rotation_euler = (-0.9, 0, 0); P[-1].location = (0, 0.3, 0.78 * 0.0)
    P.append(paint(cyl((0, 0, 0.8), (0, 0, 0.82), 0.31, 0.31, 24), C(0.3, 0.3, 0.3)))
    for k in range(3): a = k / 3 * 2 * math.pi; P.append(paint(cyl((math.cos(a) * 0.18, math.sin(a) * 0.18, 0.6), (math.cos(a) * 0.3, math.sin(a) * 0.3, 0.0), 0.02, 0.02, 6), C(0.7, 0.7, 0.72)))
    for k in range(4): P.append(paint(sphere((-0.15 + k * 0.1, -0.05 + (k % 2) * 0.1, 0.85), 1, (0.05, 0.12, 0.03), 1), C(0.55, 0.22, 0.12)))
    return obj_group(name, {'': P})

def stool(name, col):
    P = [paint(cyl((0, 0, 0.42), (0, 0, 0.48), 0.2, 0.2, 20), C(*col))]
    for k in range(3): a = k / 3 * 2 * math.pi; P.append(paint(cyl((math.cos(a) * 0.12, math.sin(a) * 0.12, 0.42), (math.cos(a) * 0.17, math.sin(a) * 0.17, 0), 0.025, 0.025, 6), C(*[v * 0.8 for v in col])))
    return obj_group(name, {'': P})

def signpost(name, board):
    P = [box((0, 0, 0.55), (0.08, 0.08, 1.1), C(0.48, 0.32, 0.2), 0.01), box((0, -0.06, 0.85), (0.8, 0.05, 0.5), C(0.56, 0.38, 0.22), 0.02), box((0, -0.09, 0.85), (0.7, 0.01, 0.4), C(*board), 0.004)]
    return obj_group(name, {'': P})

def bridge(name, kind):
    P = []; L, Wd = 4.6, 1.8
    def arc(t): return 0.55 * math.sin(math.pi * t)
    if kind == 'pierre':
        st = C(0.66, 0.66, 0.66)
        for k in range(14):
            t0, t1 = k / 14, (k + 1) / 14; x0, x1 = -L / 2 + t0 * L, -L / 2 + t1 * L
            P.append(slab(Vector((x0, -Wd / 2, arc(t0))), Vector((x1 - x0, 0, arc(t1) - arc(t0))).normalized(), math.hypot(x1 - x0, arc(t1) - arc(t0)), Wd, 0.25, st))
            for sy in (-1, 1): P.append(box(((x0 + x1) / 2, sy * (Wd / 2 - 0.08), (arc(t0) + arc(t1)) / 2 + 0.42), (x1 - x0, 0.16, 0.4), C(0.6, 0.6, 0.6), 0.02))
        for sx in (-1, 1): P.append(paint(lathe('pillar', [(0.18, 0), (0.18, 0.7), (0.22, 0.75), (0.0, 0.8)], 8), C(0.58, 0.58, 0.58))); P[-1].location = (sx * L / 2, 0, 0)
    else:
        wood = C(0.72, 0.45, 0.25) if kind == 'zen' else C(0.15, 0.15, 0.16)
        for k in range(16):
            t = (k + 0.5) / 16; x = -L / 2 + t * L; P.append(box((x, 0, arc(t) + 0.05), (L / 16 - 0.02, Wd, 0.07), wood, 0.01))
        for sy in (-1, 1):
            for k in range(9): t = k / 8; P.append(box((-L / 2 + t * L, sy * (Wd / 2 - 0.05), arc(t) + 0.4), (0.07, 0.07, 0.75), wood, 0.01))
            for k in range(8):
                t0, t1 = k / 8, (k + 1) / 8; a = Vector((-L / 2 + t0 * L, sy * (Wd / 2 - 0.05), arc(t0) + 0.78)); b = Vector((-L / 2 + t1 * L, sy * (Wd / 2 - 0.05), arc(t1) + 0.78))
                P.append(paint(cyl(a, b, 0.045, 0.045, 8), wood))
    return obj_group(name, {'': P})


# ================================================================== v2 : modèles refaits (retours du 17/12 18h)
from trees2 import vc_material
from trees3 import shell_from, cover, bake_shell

def jitter(o, amt, seed):
    rnd = random.Random(seed); bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts: v.co += Vector(((rnd.random() - 0.5) * amt, (rnd.random() - 0.5) * amt, (rnd.random() - 0.5) * amt))
    bm.to_mesh(o.data); bm.free(); return o

STONES = [(0.62, 0.6, 0.56), (0.55, 0.53, 0.5), (0.68, 0.64, 0.57), (0.5, 0.5, 0.48), (0.6, 0.57, 0.5), (0.48, 0.5, 0.44)]
def rstone(loc, size, seed, pal=STONES):
    """pierre naturelle : ellipsoïde bosselée, teinte prise dans une palette"""
    rnd = random.Random(seed); o = sphere(loc, 1, size, 2); sel([o]); bpy.ops.object.transform_apply(scale=True)
    jitter(o, min(size) * 0.35, seed); bpy.ops.object.shade_flat()
    return paint(o, C(*pal[rnd.randrange(len(pal))]))

def ashlar(loc, size, seed, pal=((0.86, 0.8, 0.68), (0.8, 0.74, 0.62), (0.9, 0.85, 0.74), (0.76, 0.71, 0.6))):
    rnd = random.Random(seed); o = box(loc, size, C(*pal[rnd.randrange(len(pal))]), 0.02); return jitter(o, 0.01, seed)

def green_leaves(L_obj, col):
    """les feuilles sont ombrées en gris : on les teinte en vert (couleurs par sommet)"""
    ca = L_obj.data.color_attributes[0]
    for d in ca.data:
        c = d.color; d.color = (c[0] * col[0], c[1] * col[1], c[2] * col[2], 1)
    return L_obj

def leafy(shells, tag, size, seed, col=(0.42, 0.72, 0.32), style='oval', nzmin=-0.3):
    sh = shell_from(shells, 'shell', voxel=0.025, smooth=6, target=1800)
    L = cover(sh, style, size, size * 0.5, seed, (0, 0, 0.3), 0.18, nzmin=nzmin)
    lv = green_leaves(L.obj('leaves', vc_material('leafvc' + tag)), col); bake_shell(sh, lv, tag + '_sh', 256)
    return [sh, lv]

def table_ironwood():
    wood, dark = C(0.58, 0.38, 0.22), C(0.42, 0.27, 0.15); P = []
    for k in range(5): P.append(jitter(box((-0.0, -0.44 + k * 0.22, 0.76), (1.8, 0.205, 0.06), C(*[(0.6, 0.4, 0.23), (0.56, 0.37, 0.21), (0.62, 0.42, 0.25)][k % 3]), 0.012), 0.004, k))   # 5 planches
    for sx in (-1, 1): P.append(box((sx * 0.78, 0, 0.7), (0.07, 1.0, 0.07), dark, 0.01))   # traverses sous le plateau
    for sy in (-1, 1): P.append(box((0, sy * 0.46, 0.7), (1.5, 0.05, 0.08), dark, 0.01))   # ceinture
    for sx in (-1, 1):
        for sy in (-1, 1):
            P.append(box((sx * 0.75, sy * 0.42, 0.36), (0.09, 0.09, 0.68), wood, 0.012))
            P.append(paint(cyl((sx * 0.75, sy * 0.42, 0.0), (sx * 0.75, sy * 0.42, 0.04), 0.06, 0.055, 12), dark))
        P.append(box((sx * 0.75, 0, 0.16), (0.05, 0.84, 0.05), dark, 0.008))   # entretoises
    P.append(box((0, 0, 0.16), (1.5, 0.05, 0.05), dark, 0.008))
    for x in (-0.55, 0.55): P.append(paint(cyl((x, 0.38, 0.8), (x, 0.38, 0.81), 0.08, 0.08, 16), C(0.95, 0.93, 0.88)))   # deux assiettes
    return obj_group('G_table_bois_fer', {'': P})

def wall_stone():
    P = []; k = 0
    for r in range(4):
        x = -0.5 + (0.1 if r % 2 else 0)
        while x < 0.5:
            w = 0.18 + random.Random(k).random() * 0.12; w = min(w, 0.52 - x)
            if w > 0.06:
                for side in (-1, 1): P.append(rstone((x + w / 2, side * 0.08, 0.1 + r * 0.17), (w / 2 + 0.015, 0.11, 0.095), k * 2 + side))
            x += w; k += 1
    for j in range(5): P.append(rstone((-0.4 + j * 0.2, 0, 0.75), (0.11, 0.15, 0.06), 300 + j, ((0.52, 0.55, 0.46), (0.46, 0.5, 0.4), (0.58, 0.58, 0.52))))   # chaperon moussu
    P.append(box((0, 0, 0.36), (0.96, 0.12, 0.66), C(0.36, 0.34, 0.32), 0))   # cœur (on ne voit jamais à travers)
    tufts = [paint(sphere((x, -0.14, z), 0.05, (1, 0.6, 0.6), 1), C(0.4, 0.6, 0.3)) for x, z in [(-0.3, 0.05), (0.22, 0.42), (0.4, 0.05)]]
    return obj_group('G_muret_pierre', {'': P + tufts})

def hedge():
    sh = [box((0, 0, 0.45), (0.98, 0.56, 0.82), C(0.3, 0.5, 0.2), 0.1)]
    parts = leafy(sh, 'haie', 0.1, 11, (0.36, 0.64, 0.28), 'oval', -0.6)
    trunk = [paint(cyl((x, 0, 0), (x, 0, 0.12), 0.03, 0.025, 6), C(0.3, 0.2, 0.12)) for x in (-0.3, 0, 0.3)]
    return obj_group('G_haie', {'': parts + trunk})

def archway():
    P = []; k = 0
    for sx in (-1, 1):
        P.append(ashlar((sx * 0.68, 0, 0.07), (0.44, 0.44, 0.14), 900 + sx))   # socle
        for c in range(7): P.append(ashlar((sx * 0.68, 0, 0.2 + c * 0.2), (0.34 - (c % 2) * 0.02, 0.34, 0.19), k)); k += 1
        P.append(ashlar((sx * 0.68, 0, 1.6), (0.42, 0.42, 0.08), 950 + sx))   # imposte
    R0, R1, H = 0.5, 0.84, 1.64
    n = 13
    for i in range(n):
        a0, a1 = math.pi * i / n + 0.008, math.pi * (i + 1) / n - 0.008; bm = bmesh.new(); vs = []
        r1 = R1 + (0.08 if i == n // 2 else 0)
        for (a, r) in [(a0, R0), (a1, R0), (a1, r1), (a0, r1)]:
            for y in (-0.18 - (0.03 if i == n // 2 else 0), 0.18 + (0.03 if i == n // 2 else 0)): vs.append(bm.verts.new((math.cos(a) * r, y, H + math.sin(a) * r)))
        bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('vs'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('vs', me); bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(C(*[(0.86, 0.8, 0.68), (0.8, 0.74, 0.62), (0.9, 0.85, 0.74)][i % 3])); P.append(o)
    # rosier grimpant : feuillage sur un côté de l'arche + roses
    path = [Vector((-0.86, -0.2, 0.1 + t * 0.2)) for t in range(8)] + [Vector((math.cos(a) * 0.92, -0.2, H + math.sin(a) * 0.92)) for a in [math.pi * (1 - t / 8) for t in range(6)]]
    vine = leafy([sphere(tuple(q), 0.11, (1, 0.8, 1), 2) for q in path], 'arche', 0.07, 5, (0.38, 0.62, 0.3), 'maple', -0.9)
    roses = []; rnd = random.Random(2)
    for q in path[2:]:
        for j in range(2):
            c = q + Vector(((rnd.random() - 0.5) * 0.16, -0.08, (rnd.random() - 0.5) * 0.16))
            for t in range(6): a = t / 6 * 2 * math.pi; roses.append(paint(sphere((c.x + math.cos(a) * 0.022, c.y, c.z + math.sin(a) * 0.022), 0.024, (1, 0.6, 1), 1), C(0.95, 0.45, 0.55)))
            roses.append(paint(sphere(tuple(c + Vector((0, -0.01, 0))), 0.02, sub=1), C(0.8, 0.25, 0.35)))
    return obj_group('G_arche_pierre', {'': P + vine, 'sway': roses})

def rope_fence():
    wood, dark = C(0.52, 0.36, 0.22), C(0.4, 0.27, 0.16); P = []
    for x in (-0.45, 0.45):
        P.append(paint(cyl((x, 0, -0.05), (x, 0, 0.8), 0.055, 0.05, 10), wood))
        P.append(paint(sphere((x, 0, 0.8), 0.052, (1, 1, 0.5), 2), dark))
        for z in (0.45, 0.72): bpy.ops.mesh.primitive_torus_add(major_radius=0.065, minor_radius=0.012, location=(x, 0, z)); P.append(paint(bpy.context.object, C(0.4, 0.38, 0.36)))
    rope = C(0.84, 0.72, 0.5)
    for z0, sag in ((0.72, 0.12), (0.45, 0.08)):
        for strand in range(2):   # corde torsadée : deux brins en hélice
            pts = []
            for t in range(41):
                u = t / 40; x = -0.45 + u * 0.9; z = z0 - sag * math.sin(math.pi * u); a = u * 28 + strand * math.pi
                pts.append(Vector((x, math.cos(a) * 0.012, z + math.sin(a) * 0.012)))
            for a, b in zip(pts, pts[1:]): P.append(paint(cyl(a, b, 0.013, 0.013, 5), rope))
    return obj_group('G_corde', {'': P})

def bed_base(name, kind):
    """parterre : bordure (bois ou pierre), terre, tapis de feuillage ; les fleurs sont ajoutées par le jeu"""
    P = []
    if kind == 'bois':
        for sx, sy, lx, ly in [(0, -0.47, 1.0, 0.07), (0, 0.47, 1.0, 0.07), (-0.47, 0, 0.07, 0.88), (0.47, 0, 0.07, 0.88)]: P.append(box((sx, sy, 0.1), (lx, ly, 0.2), C(0.52, 0.34, 0.2), 0.012))
        for sx in (-1, 1):
            for sy in (-1, 1): P.append(box((sx * 0.47, sy * 0.47, 0.12), (0.09, 0.09, 0.24), C(0.42, 0.27, 0.15), 0.01))
    else:
        k = 0
        for side in range(4):
            for j in range(6):
                t = -0.42 + j * 0.168; x, y = [(t, -0.46), (t, 0.46), (-0.46, t), (0.46, t)][side]
                P.append(rstone((x, y, 0.08), (0.095, 0.09, 0.08), 700 + k)); k += 1
    P.append(box((0, 0, 0.12), (0.86, 0.86, 0.1), C(0.3, 0.2, 0.13), 0.02))
    P += leafy([sphere((x, y, 0.16), 0.24, (1, 1, 0.35), 2) for x in (-0.2, 0.2) for y in (-0.2, 0.2)], name, 0.075, len(name), (0.4, 0.66, 0.3), 'oval', -0.2)
    return obj_group(name, {'': P})

def signpost(name, board):
    wood, dark = C(0.5, 0.34, 0.2), C(0.36, 0.24, 0.14); P = []
    for x in (-0.5, 0.5):
        P.append(paint(cyl((x, 0, 0), (x, 0, 1.35), 0.055, 0.048, 10), wood)); P.append(paint(sphere((x, 0, 1.36), 0.05, (1, 1, 0.6), 2), dark))
    P.append(paint(cyl((-0.56, 0, 1.22), (0.56, 0, 1.22), 0.035, 0.035, 8), dark))   # traverse
    for x in (-0.32, 0.32): P.append(paint(cyl((x, 0, 1.2), (x, -0.02, 1.0), 0.01, 0.01, 5), C(0.82, 0.7, 0.48)))   # cordes
    for k in range(3): P.append(jitter(box((0, -0.03, 0.62 + k * 0.13), (0.9, 0.05, 0.12), C(*[(0.62, 0.42, 0.25), (0.58, 0.39, 0.23), (0.65, 0.45, 0.27)][k]), 0.012), 0.004, k))   # planches
    P.append(box((0, -0.06, 0.75), (0.94, 0.02, 0.04), dark, 0.004)); P.append(box((0, -0.06, 0.88), (0.94, 0.02, 0.04), dark, 0.004))
    P.append(box((0, -0.06, 0.48 + 0.08), (0.94, 0.02, 0.04), dark, 0.004))
    T = []
    if name == 'G_panneau_bienvenue':
        bpy.ops.object.text_add(location=(0, -0.075, 0.72)); t = bpy.context.object; t.data.body = 'Bienvenue'; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.size = 0.17; t.data.extrude = 0.006
        t.rotation_euler = (math.pi / 2, 0, 0); sel([t]); bpy.ops.object.convert(target='MESH'); paint(t, C(0.98, 0.93, 0.78)); T.append(t)
        for x in (-0.38, 0.38):   # petites fleurs peintes
            for a in range(5): T.append(paint(sphere((x + math.cos(a * 1.256) * 0.025, -0.07, 0.6 + math.sin(a * 1.256) * 0.025), 0.018, (1, 0.4, 1), 1), C(0.95, 0.5, 0.6)))
    else:
        T.append(box((0, -0.07, 0.75), (0.7, 0.01, 0.32), C(*board), 0.003))
    # jardinière au pied
    P.append(box((0, -0.05, 0.1), (0.7, 0.22, 0.2), C(0.5, 0.33, 0.2), 0.01))
    S = leafy([sphere((x, -0.05, 0.22), 0.12, (1, 0.8, 0.6), 2) for x in (-0.2, 0.05, 0.25)], name + 'jd', 0.06, 3, (0.4, 0.66, 0.3), 'oval', -0.2)
    fl = []
    for k in range(9):
        x = -0.28 + k * 0.07; c = [(0.98, 0.82, 0.3), (0.95, 0.5, 0.6), (1, 1, 1)][k % 3]
        for a in range(5): fl.append(paint(sphere((x + math.cos(a * 1.256) * 0.02, -0.05 + math.sin(a * 1.256) * 0.02, 0.33 + (k % 2) * 0.03), 0.018, (1, 1, 0.4), 1), C(*c)))
    return obj_group(name, {'': P + T + S, 'sway': fl})

def bbq(name, col):
    P = []; m = mat(name + 'm', col, 0.25, 0.2); blk = C(0.12, 0.12, 0.13); steel = mat('steel', (0.75, 0.75, 0.77), 0.3, 0.9)
    P.append(paint(lathe('bowl', [(0.0, 0.5), (0.18, 0.52), (0.3, 0.6), (0.36, 0.72), (0.37, 0.8)], 28, cap_top=False), m))   # cuve
    P.append(paint(lathe('lid', [(0.37, 0.0), (0.34, 0.1), (0.25, 0.2), (0.12, 0.25), (0.0, 0.26)], 28, cap_bot=False), m)); P[-1].location = (0, 0.33, 0.84); P[-1].rotation_euler = (-1.15, 0, 0)   # couvercle ouvert
    P.append(paint(cyl((0, 0.56, 1.06), (0, 0.6, 1.1), 0.03, 0.03, 8), blk))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.37, minor_radius=0.012, location=(0, 0, 0.8)); P.append(paint(bpy.context.object, steel))
    for k in range(9): x = -0.3 + k * 0.075; h = math.sqrt(max(0, 0.36 ** 2 - x * x)); P.append(paint(cyl((x, -h, 0.79), (x, h, 0.79), 0.006, 0.006, 4), steel))   # grille
    for k in range(3):
        a = k / 3 * 2 * math.pi + 0.5; P.append(paint(cyl((math.cos(a) * 0.2, math.sin(a) * 0.2, 0.55), (math.cos(a) * 0.36, math.sin(a) * 0.36, 0.0), 0.022, 0.022, 8), steel))
    for sx in (-1, 1): P.append(paint(cyl((sx * 0.36 * math.cos(2.6), 0.36 * math.sin(2.6), 0.06), (sx * 0.36 * math.cos(2.6), 0.36 * math.sin(2.6) + 0.02, 0.06), 0.07, 0.07, 14), blk))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.01, location=(0, 0, 0.2)); P.append(paint(bpy.context.object, steel))   # anneau de pieds
    P.append(paint(lathe('ash', [(0.0, 0.0), (0.12, 0.0), (0.13, 0.06)], 18, cap_top=False), steel)); P[-1].location = (0, 0, 0.3)
    for sx in (-1, 1): P.append(paint(cyl((sx * 0.38, -0.06, 0.74), (sx * 0.38, 0.06, 0.74), 0.018, 0.018, 6), blk))   # poignées
    food = [paint(cyl((-0.18 + k * 0.1, -0.12, 0.81), (-0.18 + k * 0.1, 0.12, 0.81), 0.028, 0.028, 10), C(0.62, 0.3, 0.16)) for k in range(4)]
    ember = [paint(sphere((math.cos(k) * 0.12, math.sin(k) * 0.12, 0.62), 0.05, (1, 1, 0.5), 1), mat('ember', (1, 0.35, 0.08), 0.6, emit=1.6)) for k in range(6)]
    return obj_group(name, {'': P + food, 'lamp': ember})

def flame_tongue(cx, cy, h, r, tilt, col, emit, nm):
    prof = [(0.0, 0.0), (r * 0.7, h * 0.08), (r, h * 0.25), (r * 0.8, h * 0.5), (r * 0.42, h * 0.75), (r * 0.12, h * 0.93), (0.0, h)]
    o = lathe(nm, prof, 12, m=mat(nm + 'm', col, 0.6, emit=emit)); o.location = (cx, cy, 0.1); o.rotation_euler = (tilt[0], tilt[1], 0); return o

def campfire():
    P = []
    for k in range(11): a = k / 11 * 2 * math.pi; P.append(rstone((math.cos(a) * 0.36, math.sin(a) * 0.36, 0.06), (0.09, 0.08, 0.07), 400 + k))
    bark, cut = C(0.34, 0.22, 0.13), C(0.78, 0.62, 0.42)
    for k in range(5):   # bûches en tipi
        a = k / 5 * 2 * math.pi; b0 = Vector((math.cos(a) * 0.27, math.sin(a) * 0.27, 0.04)); b1 = Vector((math.cos(a) * 0.04, math.sin(a) * 0.04, 0.38))
        P.append(paint(cyl(b0, b1, 0.045, 0.035, 9), bark)); P.append(paint(cyl(b0 - (b1 - b0).normalized() * 0.005, b0, 0.046, 0.046, 9), cut))
    ash = paint(cyl((0, 0, 0.0), (0, 0, 0.03), 0.26, 0.24, 18), C(0.25, 0.22, 0.2)); P.append(ash)
    ember = [paint(sphere((math.cos(k * 1.3) * 0.13, math.sin(k * 1.3) * 0.13, 0.05), 0.04, (1, 1, 0.6), 1), mat('ember2', (1, 0.32, 0.06), 0.6, emit=0.9)) for k in range(8)]
    rnd = random.Random(3)
    F1 = [flame_tongue(math.cos(a) * 0.1, math.sin(a) * 0.1, 0.36 + rnd.random() * 0.2, 0.075, (math.sin(a) * 0.28, -math.cos(a) * 0.28), (0.95, 0.22, 0.04), 0.9, 'fo') for a in [k * 0.9 for k in range(7)]]
    F2 = [flame_tongue(math.cos(a) * 0.06, math.sin(a) * 0.06, 0.34 + rnd.random() * 0.12, 0.06, (math.sin(a) * 0.18, -math.cos(a) * 0.18), (1.0, 0.5, 0.06), 1.1, 'fm') for a in [0.4 + k * 1.57 for k in range(4)]]
    F3 = [flame_tongue(math.cos(a) * 0.03, math.sin(a) * 0.03, 0.22, 0.045, (0.05 * math.sin(a), 0.05 * math.cos(a)), (1.0, 0.82, 0.3), 1.3, 'fi') for a in (0, 2.1, 4.2)]
    return obj_group('G_feu_de_camp', {'': P, 'lamp': ember, 'flame': F1, 'flameb': F2, 'flamec': F3})

def tipi(name, col, band1, band2):
    P = []
    def colfn(k, q):
        # bandes décoratives : zigzags et triangles autour du tipi
        if q in (2, 3): return band1 if (k + q) % 2 == 0 else col
        if q == 6: return band2
        if q == 1: return band2 if k % 3 == 0 else col
        return col
    prof = [(0.82, 0.0), (0.78, 0.1), (0.7, 0.3), (0.62, 0.48), (0.54, 0.64), (0.46, 0.8), (0.38, 0.96), (0.3, 1.12), (0.2, 1.3), (0.12, 1.45)]
    cone = lathe('tipi', prof, 24, colfn=colfn, cap_top=False, cap_bot=False); P.append(cone)
    # ouverture de porte (rabats relevés) : triangle sombre devant
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.24, -0.79, 0.01), (0.24, -0.79, 0.01), (0, -0.62, 0.62)]]; bm.faces.new(vs); me = bpy.data.meshes.new('door'); bm.to_mesh(me); bm.free()
    d = bpy.data.objects.new('door', me); bpy.context.scene.collection.objects.link(d); d.data.materials.append(C(0.18, 0.12, 0.1)); P.append(d)
    for sx in (-1, 1): o = box((sx * 0.27, -0.74, 0.32), (0.16, 0.02, 0.5), C(*col), 0.004); o.rotation_euler = (0.12, 0, sx * 0.5); P.append(o)
    for k in range(7):   # perches qui dépassent en haut
        a = k / 7 * 2 * math.pi; P.append(paint(cyl((math.cos(a) * 0.8, math.sin(a) * 0.8, 0), (-math.cos(a) * 0.16, -math.sin(a) * 0.16, 1.85), 0.022, 0.018, 6), C(0.5, 0.34, 0.2)))
    for k in range(6): P.append(paint(cyl((0, -0.6 + k * 0.0, 0.0), (0, 0, 0), 0.0001, 0.0001, 3), C(0, 0, 0))) if False else None
    for k in range(10): a = k / 10 * 2 * math.pi; P.append(paint(cyl((math.cos(a) * 0.8, math.sin(a) * 0.8, 0.0), (math.cos(a) * 0.86, math.sin(a) * 0.86, -0.02), 0.012, 0.012, 4), C(0.4, 0.3, 0.2)))   # piquets
    return obj_group(name, {'': [p for p in P if p]})

def tent(name, col, col2):   # tentes canadiennes plus détaillées (bleue / verte)
    P = []; m = C(*col)
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.72, -0.78, 0), (0.72, -0.78, 0), (0, -0.78, 1.2), (-0.72, 0.78, 0), (0.72, 0.78, 0), (0, 0.78, 1.2)]]
    bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('tent'); bm.to_mesh(me); bm.free(); t = bpy.data.objects.new('tent', me); bpy.context.scene.collection.objects.link(t); t.data.materials.append(m); P.append(t)
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-0.36, -0.785, 0), (0.36, -0.785, 0), (0, -0.785, 0.8)]]; bm.faces.new(vs); me = bpy.data.meshes.new('door'); bm.to_mesh(me); bm.free()
    d = bpy.data.objects.new('door', me); bpy.context.scene.collection.objects.link(d); d.data.materials.append(C(0.16, 0.14, 0.16)); P.append(d)
    for sx in (-1, 1): o = box((sx * 0.3, -0.84, 0.36), (0.2, 0.02, 0.62), C(*col2), 0.004); o.rotation_euler = (0.15, 0, sx * 0.55); P.append(o)
    P.append(paint(cyl((0, -1.0, 1.2), (0, 1.0, 1.2), 0.022, 0.022, 8), C(0.55, 0.4, 0.25)))
    for sy in (-1.0, 1.0):
        P.append(paint(cyl((0, sy, 0), (0, sy, 1.24), 0.02, 0.02, 6), C(0.55, 0.4, 0.25)))
        for sx in (-1, 1): P.append(paint(cyl((0, sy, 1.18), (sx * 0.5, sy * 1.35, 0), 0.006, 0.006, 4), C(0.9, 0.85, 0.7)))
    for sx in (-1, 1): P.append(box((sx * 0.38, 0, 0.62), (0.02, 1.5, 0.04), C(*col2), 0.003))   # bandes de couleur
    return obj_group(name, {'': P})


def lamp_triple(name, col):
    """lampadaire de place à trois lanternes (style ville ancienne)"""
    m = mat(name + 'm', col, 0.35, 0.5); P = []; G = []
    P.append(paint(lathe('base', [(0.22, 0), (0.22, 0.1), (0.14, 0.16), (0.09, 0.45), (0.06, 0.5)], 16, cap_top=False), m))
    P.append(paint(cyl((0, 0, 0.45), (0, 0, 2.6), 0.055, 0.045, 12), m))
    for k in range(3):
        a = k / 3 * 2 * math.pi; ex, ey = math.cos(a) * 0.5, math.sin(a) * 0.5
        P.append(paint(cyl((0, 0, 2.45), (ex * 0.9, ey * 0.9, 2.62), 0.02, 0.02, 6), m))
        for t in range(6):   # volute
            u = t / 6; P.append(paint(sphere((ex * 0.5 * u, ey * 0.5 * u, 2.3 + 0.25 * u + 0.05 * math.sin(u * 6)), 0.018, sub=1), m))
        P.append(paint(lathe('cage', [(0.05, 2.62), (0.11, 2.66), (0.11, 2.7)], 6, cap_top=False), m)); P[-1].location = (ex, ey, 0)
        gl = lathe('glass', [(0.11, 2.7), (0.14, 2.95)], 6, m=mat('lampglass', (1.0, 0.92, 0.7), 0.2, emit=2.5), cap_top=True, cap_bot=True); gl.location = (ex, ey, 0); G.append(gl)
        r = paint(lathe('roof', [(0.18, 2.95), (0.05, 3.08), (0.0, 3.12)], 6, cap_top=False), m); r.location = (ex, ey, 0); P.append(r)
    P.append(paint(sphere((0, 0, 2.7), 0.06, sub=1), m))
    return obj_group(name, {'': P, 'lamp': G})

def lamp_hook(name, col):
    """lanterne suspendue à une crosse de berger"""
    m = mat(name + 'm', col, 0.35, 0.5); P = []
    P.append(paint(cyl((0, 0, 0), (0, 0, 2.3), 0.035, 0.03, 10), m))
    pts = [(0.45 * math.sin(t / 10 * math.pi / 2), 0, 2.3 + 0.28 * math.sin(t / 10 * math.pi)) for t in range(11)]
    for a, b in zip(pts, pts[1:]): P.append(paint(cyl(a, b, 0.028, 0.028, 8), m))
    hx = pts[-1][0]
    P.append(paint(cyl((hx, 0, 2.3), (hx, 0, 2.25), 0.008, 0.008, 4), m))
    P.append(paint(lathe('top', [(0.03, 2.25), (0.12, 2.18), (0.13, 2.14)], 8, cap_top=False), m)); P[-1].location = (hx, 0, 0)
    gl = lathe('glass', [(0.11, 2.14), (0.1, 1.86)], 8, m=mat('lampglass', (1.0, 0.92, 0.7), 0.2, emit=2.5), cap_top=True, cap_bot=True); gl.location = (hx, 0, 0)
    P.append(paint(lathe('bot', [(0.11, 1.86), (0.06, 1.8), (0.0, 1.78)], 8, cap_top=False), m)); P[-1].location = (hx, 0, 0)
    P.append(paint(lathe('base', [(0.14, 0), (0.14, 0.06), (0.06, 0.12)], 12, cap_top=False), m))
    for k in range(8): P.append(paint(sphere((math.cos(k) * 0.1, math.sin(k) * 0.1, 0.1 + k * 0.25), 0.045, (1, 1, 0.6), 1), C(0.36, 0.58, 0.3)))   # lierre grimpant
    return obj_group(name, {'': P, 'lamp': [gl]})

def garland(name):
    """guirlande lumineuse entre deux poteaux en bois (allumable/éteignable)"""
    wood = C(0.5, 0.34, 0.2); P = []; B = []
    for x in (-0.9, 0.9): P.append(paint(cyl((x, 0, 0), (x, 0, 1.9), 0.045, 0.04, 8), wood)); P.append(paint(sphere((x, 0, 1.92), 0.05, sub=1), wood))
    cols = [(1, 0.85, 0.5), (1, 0.6, 0.55), (0.7, 0.85, 1), (0.8, 1, 0.6)]
    pts = []
    for t in range(25): u = t / 24; pts.append((-0.9 + 1.8 * u, 0, 1.85 - 0.35 * math.sin(math.pi * u)))
    for a, b in zip(pts, pts[1:]): P.append(paint(cyl(a, b, 0.006, 0.006, 4), C(0.15, 0.15, 0.15)))
    for k in range(1, 12): q = pts[k * 2]; B.append(paint(sphere((q[0], 0, q[2] - 0.07), 0.05, (1, 1, 1.4), 1), mat('bulb%d' % (k % 4), cols[k % 4], 0.3, emit=2.0)))
    return obj_group(name, {'': P, 'lamp': B})

if __name__ == '__main__':
    reset()
    bench_iron('G_banc_fer_noir', (0.13, 0.13, 0.14)); bench_iron('G_banc_fer_blanc', (0.9, 0.9, 0.88)); bench_log(); bench_stone()
    picnic('G_pique_nique_nature', (0.62, 0.42, 0.26)); picnic('G_pique_nique_clair', (0.86, 0.68, 0.45)); picnic('G_pique_nique_sombre', (0.78, 0.58, 0.36), (0.32, 0.22, 0.16)); table_ironwood()
    for nm, c in [('noir', (0.12, 0.12, 0.12)), ('blanc', (0.92, 0.9, 0.84)), ('vert', (0.18, 0.4, 0.28)), ('brun', (0.4, 0.24, 0.16))]: street_lamp('G_lampadaire_' + nm, c)
    lamp_triple('G_lampadaire_triple', (0.12, 0.12, 0.12)); lamp_triple('G_lampadaire_triple_vert', (0.18, 0.4, 0.28)); lamp_hook('G_lanterne_crosse', (0.12, 0.12, 0.12)); garland('G_guirlande')
    stone_lantern('G_lanterne_pierre', (0.58, 0.58, 0.56)); stone_lantern('G_lanterne_mousse', (0.5, 0.54, 0.46))
    fountain('G_fontaine_grande', 2); fountain('G_fontaine_etages', 3); fountain_rock()
    fence_lattice('G_treillis', (0.8, 0.55, 0.3)); fence_country(); fence_iron('G_grille_volutes', True); fence_iron('G_grille_fer', False); wall_brick(); wall_stone(); hedge(); archway(); rope_fence()
    bed_base('G_parterre_bois', 'bois'); bed_base('G_parterre_pierre', 'pierre'); planter_brick(); wheelbarrow()
    for nm, h, s in [('rouge', (0.85, 0.15, 0.15), (0.3, 0.45, 0.8)), ('vert', (0.25, 0.6, 0.3), (0.85, 0.75, 0.3)), ('orange', (0.95, 0.55, 0.15), (0.3, 0.5, 0.35)), ('bleu', (0.35, 0.5, 0.9), (0.6, 0.3, 0.2)), ('violet', (0.6, 0.45, 0.85), (0.3, 0.45, 0.8)), ('brun', (0.5, 0.35, 0.2), (0.4, 0.5, 0.3))]: gnome('G_nain_' + nm, h, s)
    flamingo('G_flamant_rose', (0.98, 0.42, 0.62)); flamingo('G_flamant_clair', (1.0, 0.7, 0.78))
    campfire(); tipi('G_tente_jaune', (0.96, 0.86, 0.62), (0.75, 0.3, 0.2), (0.2, 0.45, 0.6)); tent('G_tente_bleue', (0.22, 0.3, 0.55), (0.6, 0.4, 0.2)); tent('G_tente_verte', (0.6, 0.8, 0.35), (0.98, 0.84, 0.3))
    bbq('G_barbecue_rouge', (0.75, 0.12, 0.12)); bbq('G_barbecue_vert', (0.15, 0.42, 0.25)); stool('G_tabouret_bois', (0.55, 0.36, 0.22)); stool('G_tabouret_clair', (0.9, 0.86, 0.75))
    signpost('G_panneau_bienvenue', (0.2, 0.45, 0.32)); signpost('G_panneau_message', (0.96, 0.94, 0.85)); signpost('G_panneau_carte', (0.9, 0.8, 0.6))
    bridge('G_pont_pierre', 'pierre'); bridge('G_pont_zen', 'zen'); bridge('G_pont_fer', 'fer')
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + 'garden.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('ok', len([o for o in bpy.data.objects if o.parent is None]))
