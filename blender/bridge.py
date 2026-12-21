"""Pont médiéval en pierre (BR_pierre) : tablier pavé en dos d'âne, arche en plein cintre avec claveaux,
tympans en pierres de taille appareillées, parapets à deux assises + chaperon, piles d'about avec avant-becs
et piliers coiffés. Long. 6 m (axe X), larg. 2,2 m. Hauteur du tablier : 0,25·(1-u²) (comme la marche en jeu)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector
from blib import reset, sel

OUT = '/home/claude/blender/out/'
R = random.Random(7)
L = 6.0; HALF = L / 2; W_IN = 0.9; WALL = 0.22
def deck(x): u = max(-1, min(1, x / HALF)); return 0.55 * (1 - u * u)

bm = bmesh.new(); col = bm.loops.layers.color.new('Col')
def stone(c):   # pierre calcaire chaude, variations par bloc, parfois mousse
    k = 0.82 + R.random() * 0.22; base = [c[0] * k, c[1] * k, c[2] * k]
    if R.random() < 0.06: base = [base[0] * 0.86, base[1] * 0.92, base[2] * 0.74]
    return base
def block(cx, cy, cz, sx, sy, sz, c, rz=0.0, ry=0.0, taper=0.0):
    """bloc légèrement irrégulier, chanfreiné (8 sommets + biseau fait par modificateur)"""
    vs = []
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (-1, 1):
                j = lambda: (R.random() - 0.5) * 0.012
                x, y, z = dx * sx / 2 + j(), dy * sy / 2 + j(), dz * sz / 2 + j()
                if dz > 0 and taper: x *= (1 - taper); y *= (1 - taper)
                # rotation autour de y (pente) puis z
                x, z = x * math.cos(ry) - z * math.sin(ry), x * math.sin(ry) + z * math.cos(ry)
                x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
                vs.append(bm.verts.new((cx + x, cy + y, cz + z)))
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    cc = stone(c)
    for f in F:
        try:
            face = bm.faces.new([vs[i] for i in f])
            for lp in face.loops:
                sh = 1.0 if lp.vert.co.z > cz else 0.86
                lp[col] = (cc[0] * sh, cc[1] * sh, cc[2] * sh, 1)
        except ValueError: pass

LIME = (0.78, 0.72, 0.6); GREY = (0.66, 0.63, 0.58); DARK = (0.52, 0.49, 0.45)
SPAN = 3.6; RAD = SPAN / 2; RZ = 0.78; SPRING = -0.68          # arche surbaissée (anse de panier) : la clé reste sous le tablier
def in_arch(x, z, m=0.0): return z < SPRING + (RZ + m) * math.sqrt(max(0, 1 - (x / (RAD + m)) ** 2)) if abs(x) < RAD + m else False
def apt(a, off): return math.cos(a) * (RAD + off), SPRING + math.sin(a) * (RZ + off)
def anrm(a): return math.atan2(math.sin(a) / RZ, math.cos(a) / RAD)

# 1) tablier pavé : rangées en travers, chaque pavé suit la pente
x = -HALF
while x < HALF - 1e-3:
    w = 0.26 + R.random() * 0.06; w = min(w, HALF - x); xm = x + w / 2; sl = math.atan2(deck(x + w) - deck(x), w)
    y = -W_IN; row = 0
    while y < W_IN - 1e-3:
        d = 0.24 + R.random() * 0.12; d = min(d, W_IN - y)
        block(xm, y + d / 2, deck(xm) - 0.05, w - 0.02, d - 0.02, 0.11, GREY, ry=sl)
        y += d; row += 1
    x += w
# 2) tympans (deux faces) : assises de pierres de taille, en dehors de l'arche, du tablier jusqu'à l'eau
for side in (-1, 1):
    yc = side * (W_IN + WALL / 2)
    z = -1.25; course = 0
    while z < 0.3:
        h = 0.2 + R.random() * 0.05; x = -HALF - 0.1 + (0.18 if course % 2 else 0)
        while x < HALF + 0.1:
            w = 0.34 + R.random() * 0.18; xm = x + w / 2
            top = deck(xm) - 0.02
            if z + h / 2 < top and not in_arch(xm, z + h / 2, 0.3):
                hh = min(h, top - z)
                if hh > 0.06: block(xm, yc, z + hh / 2, w - 0.025, WALL, hh - 0.025, LIME)
            x += w
        z += h; course += 1
    # 3) claveaux rayonnants (ressortent un peu) + douelle de l'intrados
    n = 17
    for k in range(n):
        a0, a1 = math.pi * k / n, math.pi * (k + 1) / n; am = (a0 + a1) / 2
        th = 0.27 + (0.04 if k % 2 else 0); cx, cz = apt(am, th / 2)
        p0, p1 = apt(a0, th / 2), apt(a1, th / 2); arc = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        block(cx, yc + side * 0.02, cz, th, WALL + 0.04, arc - 0.02, DARK if k == n // 2 else LIME, ry=anrm(am))
# fix rotation des claveaux : on les recrée proprement (orientation radiale autour de y)
bm2_kill = []
# 4) intrados (voûte) : rangées de pierres le long de l'arc, sur toute la largeur
n = 15
for k in range(n):
    a0, a1 = math.pi * k / n, math.pi * (k + 1) / n; am = (a0 + a1) / 2
    cx, cz = apt(am, 0.06); p0, p1 = apt(a0, 0.06), apt(a1, 0.06); seg = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    y = -W_IN - WALL
    while y < W_IN + WALL - 1e-3:
        d = 0.3 + R.random() * 0.15; d = min(d, W_IN + WALL - y)
        block(cx, y + d / 2, cz, 0.12, d - 0.02, seg - 0.01, DARK, ry=anrm(am))
        y += d
# 5) parapets : deux assises + chaperon débordant
for side in (-1, 1):
    yc = side * (W_IN + WALL / 2)
    for course in range(2):
        x = -HALF + 0.35 + (0.15 if course else 0)
        while x < HALF - 0.35 - 1e-3:
            w = 0.32 + R.random() * 0.14; w = min(w, HALF - 0.35 - x); xm = x + w / 2
            if w > 0.05: block(xm, yc, deck(xm) + 0.12 + course * 0.2, w - 0.02, WALL - 0.01, 0.19, LIME, ry=math.atan2(deck(xm + 0.05) - deck(xm - 0.05), 0.1))
            x += w
    x = -HALF + 0.35
    while x < HALF - 0.35 - 1e-3:
        w = 0.5; w = min(w, HALF - 0.35 - x); xm = x + w / 2
        if w > 0.05: block(xm, yc, deck(xm) + 0.47, w - 0.015, WALL + 0.09, 0.08, GREY, ry=math.atan2(deck(xm + 0.05) - deck(xm - 0.05), 0.1))
        x += w
    # piliers d'extrémité coiffés d'une pyramide + boule
    for ex in (-1, 1):
        px = ex * (HALF - 0.17)
        for c in range(3): block(px, yc, deck(px) + 0.12 + c * 0.2, 0.34, 0.34, 0.19, LIME)
        block(px, yc, deck(px) + 0.75, 0.4, 0.4, 0.08, GREY)
        block(px, yc, deck(px) + 0.88, 0.32, 0.32, 0.18, GREY, taper=0.75)
    # avant-becs (éperons triangulaires) au pied des naissances, côté amont et aval
    for ex in (-1, 1):
        bx = ex * (RAD + 0.55)
        for c in range(4):
            z = -1.2 + c * 0.22; s = 0.62 - c * 0.04
            block(bx, side * (W_IN + WALL + s * 0.35), z, s, s * 0.7, 0.2, LIME, rz=math.pi / 4, taper=0.0)
        block(bx, side * (W_IN + WALL + 0.25), -0.3, 0.5, 0.36, 0.14, GREY, rz=math.pi / 4, taper=0.55)

me = bpy.data.meshes.new('BR'); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new('BR_pierre', me); bpy.context.scene.collection.objects.link(o)
m = bpy.data.materials.new('brvc'); m.use_nodes = True; nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.92; me.materials.append(m)
bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.018; bv.segments = 1; bv.limit_method = 'ANGLE'
sel([o], o); bpy.ops.object.modifier_apply(modifier='b'); bpy.ops.object.shade_flat()
sel([o]); bpy.ops.export_scene.gltf(filepath=OUT + 'bridge.glb', export_format='GLB', use_selection=True, export_apply=True)
print('ok', len(me.polygons))
