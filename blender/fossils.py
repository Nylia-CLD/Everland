"""Fossiles réalistes (formes de base) → /tmp/fos_src2.glb, ensuite fondus + peints par smooth.py.
Blender : z en haut. Chaque fossile = un vide racine FO_<id> avec des pièces colorées."""
import bpy, math, sys, random
from mathutils import Vector, Euler
sys.path.insert(0, '/home/claude/blender')
from blib import sel

bpy.ops.wm.read_factory_settings(use_empty=True)
# on reprend l'ammonite et le trilobite déjà validés
bpy.ops.import_scene.gltf(filepath='/tmp/fos_src.glb')
for o in [o for o in bpy.data.objects if o.parent is None]:
    if o.name.split('.')[0] not in ('FO_ammonite', 'FO_trilobite'):
        for c in list(o.children_recursive) + [o]: bpy.data.objects.remove(c)

MATS = {}
def mat(hexc):
    if hexc in MATS: return MATS[hexc]
    m = bpy.data.materials.new('m%06x' % hexc); m.use_nodes = True
    c = [((hexc >> s) & 255) / 255 for s in (16, 8, 0)]; c = [x ** 2.2 for x in c]
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1); MATS[hexc] = m; return m

def root(name):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e); return e
def put(o, parent, col):
    o.data.materials.clear(); o.data.materials.append(mat(col)); o.parent = parent; return o
def ell(parent, col, loc, r, rot=(0, 0, 0), sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=loc); o = bpy.context.object; o.scale = r; o.rotation_euler = rot
    return put(o, parent, col)
def cone(parent, col, a, b, ra, rb, n=24):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=ra, radius2=rb, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return put(o, parent, col)
def horn(parent, col, base, direction, length, r0, curve=0.0, n=12, flat=1.0, up=(0, 0, 1)):
    """corne / dent / griffe : suite de disques qui s'affinent le long d'une courbe"""
    d = Vector(direction).normalized(); side = d.cross(Vector(up)).normalized() if abs(d.dot(Vector(up))) < 0.98 else Vector((1, 0, 0)); bend = side.cross(d).normalized()
    pts = []
    for k in range(n + 1):
        t = k / n; p = Vector(base) + d * length * t + bend * curve * length * t * t; pts.append(p)
    for k in range(n):
        t = k / n; r = r0 * (1 - t) ** 0.9 + 0.002
        o = cone(parent, col, pts[k], pts[k + 1], r, r0 * (1 - (k + 1) / n) ** 0.9 + 0.002, 16)
        o.scale = (flat, 1, 1) if flat != 1 else o.scale
    return pts

def displace(o, strength=0.02, size=0.08, seed=1):
    t = bpy.data.textures.new('n%d' % seed, 'CLOUDS'); t.noise_scale = size; t.noise_depth = 2
    m = o.modifiers.new('d', 'DISPLACE'); m.texture = t; m.strength = strength; m.mid_level = 0.5

STONE, STONE2, BONE, BONE2, DARK = 0xb9a78a, 0xa08c70, 0xeadcc0, 0xd6c29c, 0x4e4034

# --- fossile mystère : nodule de pierre fendu, avec le squelette d'un petit poisson en relief sur le dessus (rien ne traverse)
R = root('FO_fossile')
rk = ell(R, STONE, (0, 0, 0.07), (0.24, 0.18, 0.1), sub=5); displace(rk, 0.025, 0.12, 2)
ell(R, STONE2, (0.02, -0.01, 0.135), (0.19, 0.13, 0.035), sub=4)   # face fendue, un peu plus foncée
spine = [Vector((-0.13 + 0.26 * k / 16, 0.025 * math.sin(k / 16 * math.pi * 1.2), 0.17)) for k in range(17)]
for k, p in enumerate(spine[1:-2]):
    ell(R, BONE, p, (0.011, 0.011, 0.008))
    if 2 <= k <= 11:
        for s in (-1, 1): cone(R, BONE, p, p + Vector((-0.012, s * (0.045 - abs(k - 6.5) * 0.004), -0.004)), 0.0045, 0.002, 8)
ell(R, BONE, spine[0] + Vector((-0.02, 0, 0)), (0.035, 0.026, 0.01))   # crâne
for s in (-1, 1): cone(R, BONE, spine[-2], spine[-1] + Vector((0.04, s * 0.03, 0)), 0.006, 0.003, 8)   # queue en V

# --- dent de tyrannosaure : lame aplatie, recourbée vers l'arrière, pointe claire, racine brune
R = root('FO_dent')
horn(R, BONE, (0, 0, 0.05), (0, 0.18, 1), 0.27, 0.06, curve=-0.35, n=16, flat=0.55)
cone(R, 0x9a7a54, (0, 0, -0.02), (0, 0, 0.07), 0.05, 0.058, 24).scale = (0.6, 1, 1)
pass

# --- griffe de raptor (à la place de la plume) : griffe en faucille très courbée sur sa phalange
R = root('FO_plume')
ell(R, BONE2, (0, 0, 0.04), (0.06, 0.05, 0.045))
cone(R, BONE2, (0, -0.02, 0.04), (0, -0.12, 0.03), 0.035, 0.03, 20)
ell(R, BONE2, (0, -0.13, 0.03), (0.04, 0.035, 0.035))
horn(R, BONE, (0, 0.02, 0.06), (0, 0.6, 1), 0.24, 0.045, curve=1.1, n=18, flat=0.5)

# --- œufs de dinosaure : trois œufs allongés couchés, à moitié pris dans un bloc de grès
R = root('FO_oeuf')
slab = ell(R, 0xc6ae88, (0, 0, 0.03), (0.26, 0.21, 0.06), sub=4); displace(slab, 0.015, 0.1, 3)
for k, (x, y, a) in enumerate([(-0.08, 0.05, 0.4), (0.08, 0.06, -0.3), (0.0, -0.08, 1.5)]):
    ell(R, [0x9a8a74, 0xa49480, 0x8e7e6a][k], (x, y, 0.085), (0.12, 0.072, 0.068), rot=(0, 0, a), sub=4)

# --- crâne de tricératops : long crâne, bec crochu, petite corne nasale, deux grandes cornes frontales, grande collerette festonnée
R = root('FO_crane')
ell(R, BONE, (0, 0.0, 0.11), (0.085, 0.17, 0.1))                       # crâne allongé
ell(R, BONE, (0, 0.12, 0.08), (0.06, 0.1, 0.07))                       # museau
horn(R, BONE2, (0, 0.2, 0.08), (0, 0.6, -1), 0.09, 0.04, curve=0.3, n=8)   # bec
horn(R, BONE2, (0, 0.13, 0.15), (0, 0.4, 1), 0.06, 0.022, n=6)          # corne nasale
for s in (-1, 1):
    horn(R, BONE2, (s * 0.05, 0.02, 0.19), (s * 0.15, 0.75, 0.65), 0.24, 0.032, curve=-0.3, n=14)   # cornes frontales vers l'avant
    ell(R, DARK, (s * 0.07, 0.03, 0.15), (0.022, 0.028, 0.022))          # orbites
    horn(R, BONE2, (s * 0.08, 0.06, 0.05), (s * 1, 0.2, -0.6), 0.06, 0.02, n=6)   # cornes des joues
TH = math.radians(42)   # la collerette part de l'arrière du crâne et remonte vers l'arrière
FC = Vector((0, -0.17, 0.26)); ell(R, BONE, FC, (0.24, 0.035, 0.19), rot=(TH, 0, 0), sub=4)
ell(R, BONE, (0, -0.1, 0.17), (0.08, 0.08, 0.08))   # jonction crâne-collerette
for k in range(15):   # festons sur le bord de la collerette
    a = math.radians(-15 + k * (210 / 14)); x = math.cos(a) * 0.24; zz = math.sin(a) * 0.19
    ell(R, BONE2, FC + Vector((x, -zz * math.sin(TH), zz * math.cos(TH))), (0.028, 0.022, 0.028), sub=2)
ell(R, 0xd8c8a6, (0, 0.04, 0.03), (0.07, 0.15, 0.035))                  # mâchoire inférieure

bpy.context.view_layer.update()
sel(list(bpy.data.objects))
bpy.ops.export_scene.gltf(filepath='/tmp/fos_src2.glb', export_format='GLB', use_selection=True, export_apply=True)
print('OK fossiles')
