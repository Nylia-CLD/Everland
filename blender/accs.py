"""Accessoires modélisés dans Blender, autour de la tête standard du jeu (ellipsoïde 0.37 × 0.33 × 0.34, centre = origine de la tête).
Chaque accessoire = un vide ACC_<nom> ; ses pièces 'tint…' sont peintes en clair et prennent la couleur choisie en jeu, les pièces 'fixed…' gardent leur couleur.
Repère du jeu (x droite, y haut, z avant) → Blender (x, -z, y)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math
from mathutils import Vector
from blib import reset, sel, sphere, uv, Shader, bake, apply_all

def B(x, y, z): return (x, -z, y)
reset()
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
ROOTS = []; SLOT = [0]

def root(name):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); ROOTS.append(e); return e

def lathe(name, prof, steps=96, thick=0.0, close_top=False):
    """surface de révolution autour de l'axe vertical : prof = [(rayon, hauteur)] en repère du jeu"""
    bm = bmesh.new(); rings = []
    for k in range(steps):
        a = k / steps * 2 * math.pi; rings.append([bm.verts.new(B(r * math.cos(a), y, r * math.sin(a))) for r, y in prof])
    for k in range(steps):
        r0, r1 = rings[k], rings[(k + 1) % steps]
        for i in range(len(prof) - 1): bm.faces.new((r0[i], r1[i], r1[i + 1], r0[i + 1]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if thick: m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick; m.offset = 0; apply_all(o)
    sel([o]); bpy.ops.object.shade_smooth(); return o

def grid(name, fn, nu, nv, thick=0.0):
    """surface paramétrique fn(u, v) → point du jeu"""
    bm = bmesh.new(); V = [[bm.verts.new(B(*fn(i / nu, j / nv))) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if thick: m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick; m.offset = 0; apply_all(o)
    sel([o]); bpy.ops.object.shade_smooth(); return o

def tube(name, pts, r, closed=False, flat=None, res=10, twist=0.0):
    """tube (ou ruban plat si flat=(largeur, épaisseur)) le long d'une suite de points du jeu"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*B(*q), 1)
    sp.use_cyclic_u = closed
    if flat:
        prof = bpy.data.curves.new(name + 'p', 'CURVE'); s2 = prof.splines.new('POLY'); w, t = flat; pp = [(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)]
        s2.points.add(3); [setattr(s2.points[k], 'co', (pp[k][0], pp[k][1], 0, 1)) for k in range(4)]; s2.use_cyclic_u = True
        po = bpy.data.objects.new(name + 'p', prof); sc.collection.objects.link(po); cu.bevel_mode = 'OBJECT'; cu.bevel_object = po
    else: cu.bevel_depth = r; cu.bevel_resolution = res // 2
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); sel([o]); bpy.ops.object.convert(target='MESH')
    if flat: bpy.data.objects.remove(po)
    o = bpy.context.object; bpy.ops.object.shade_smooth(); return o

def smooth_join(objs, name, sub=1):
    sel(objs); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.object; o.name = name
    if sub: m = o.modifiers.new('sub', 'SUBSURF'); m.levels = sub; apply_all(o)
    bpy.ops.object.shade_smooth(); return o

def finish(o, parent, shader, tex=256, ao=0.45, ao_dist=0.06):
    """UV + peinture cuite (couleur + ombre douce), puis rattache à l'accessoire"""
    # pendant la cuisson, chaque pièce est écartée des autres (sinon les ombres se mélangent)
    SLOT[0] += 1; off = Vector((SLOT[0] * 3.0, 0, 0)); o.location += off; bpy.context.view_layer.update()
    uv(o); bake(o, shader, tex, ao=ao, ao_dist=ao_dist)
    o.location -= off; o.parent = parent; return o

def S_plain(n, col, lines=None):
    S = Shader(n); c = S.rgb(col)
    if lines: c = lines(S, c)
    return S.out(c)

# ================= chapeau de paille =================
R = root('ACC_strawhat')
crown = lathe('fixed_crown', [(0.312, 0.2), (0.315, 0.26), (0.305, 0.33), (0.27, 0.39), (0.19, 0.43), (0.09, 0.445), (0.0, 0.448)], thick=0.012)
brim = lathe('fixed_brim', [(0.3, 0.205), (0.38, 0.198), (0.46, 0.2), (0.53, 0.21), (0.56, 0.228)], thick=0.014)
straw = lambda S, c: S.mix(c, S.rgb((0.83, 0.66, 0.36)), S.ramp(S.math('SINE', S.math('MULTIPLY', S.math('ADD', S.vmath('LENGTH', S.P), S.math('MULTIPLY', S.noise(60, 2), 0.004)), 260.0)), 0.3, 1.0))
for o in (crown, brim): finish(o, R, S_plain('straw', (0.95, 0.82, 0.52), straw))
band = lathe('tint_band', [(0.318, 0.205), (0.321, 0.235), (0.318, 0.265)], thick=0.008)
finish(band, R, S_plain('band', (0.97, 0.97, 0.97)))
bowS = [sphere(B(0.25, 0.235, 0.19), 1, (0.035, 0.012, 0.028), 2), sphere(B(0.29, 0.235, 0.15), 1, (0.035, 0.012, 0.028), 2)]
finish(smooth_join(bowS, 'tint_knot', 0), R, S_plain('knot', (0.9, 0.9, 0.9)))

# ================= casquette =================
R = root('ACC_cap')
def capdome(u, v):   # u : tour, v : du bord à la pointe
    a = u * 2 * math.pi; ph = v * math.pi / 2
    yb = 0.09 + 0.05 * (1 - math.cos(a - math.pi / 2)) / 2 * 0 - 0.06 * (math.sin(a) < 0) * (-math.sin(a))   # bord plus bas derrière
    r = math.cos(ph); y = yb + (0.375 - yb) * math.sin(ph)
    return (0.392 * r * math.cos(a), y, 0.37 * r * math.sin(a))
dome = grid('tint_dome', capdome, 96, 24, thick=0.012)
seams = lambda S, c: S.mix(c, S.rgb((0.62, 0.62, 0.62)), S.ramp(S.math('ABSOLUTE', S.math('SINE', S.math('MULTIPLY', S.math('ARCTAN2', S.comp(S.P, 1), S.comp(S.P, 0)), 3.0))), 0.0, 0.05))
finish(dome, R, S_plain('cap', (0.96, 0.96, 0.96), lambda S, c: S.mix(seams(S, c), S.rgb((0.6, 0.6, 0.6)), S.math('SUBTRACT', 1.0, S.ramp(S.comp(S.P, 2), 0.075, 0.1)))))
def visor(u, v):   # u : largeur (-1..1), v : profondeur
    x = (u * 2 - 1) * 0.29 * (1 - 0.35 * v ** 2); zb = 0.37 * math.sqrt(max(0.0, 1 - (x / 0.392) ** 2)) - 0.02
    z = zb + v * 0.24 * (1 - 0.25 * (u * 2 - 1) ** 2); y = 0.1 - 0.04 * v - 0.05 * (u * 2 - 1) ** 2 * v
    return (x, y, z)
vis = grid('tint_visor', visor, 40, 12, thick=0.016)
finish(vis, R, S_plain('vis', (0.9, 0.9, 0.9), lambda S, c: S.mix(c, S.rgb((0.62, 0.62, 0.62)), S.ramp(S.comp(S.Nrm, 2), 0.2, -0.4))))
btn = sphere(B(0, 0.378, 0), 1, (0.03, 0.03, 0.016), 3); finish(btn, R, S_plain('btn', (0.75, 0.75, 0.75))); btn.name = 'tint_btn'

# ================= bonnet tricoté =================
R = root('ACC_beanie')
prof = [(0.405, 0.02), (0.41, 0.07), (0.404, 0.13)] ; cuff = lathe('tint_cuff', prof, thick=0.03)
ribs = lambda S, c: S.mix(c, S.rgb((0.7, 0.7, 0.7)), S.ramp(S.math('SINE', S.math('MULTIPLY', S.math('ARCTAN2', S.comp(S.P, 1), S.comp(S.P, 0)), 34.0)), 0.2, 1.0))
finish(cuff, R, S_plain('cuff', (0.9, 0.9, 0.9), ribs))
dp = [(0.388 * math.cos(t), 0.12 + 0.3 * math.sin(t) + 0.03 * math.sin(t) ** 6) for t in [k / 14 * math.pi / 2 for k in range(15)]]
dome = lathe('tint_dome', dp, thick=0.02)
knit = lambda S, c: S.mix(c, S.rgb((0.76, 0.76, 0.76)), S.ramp(S.math('SINE', S.math('ADD', S.math('MULTIPLY', S.comp(S.P, 2), 140.0), S.math('MULTIPLY', S.math('ABSOLUTE', S.math('SINE', S.math('MULTIPLY', S.math('ARCTAN2', S.comp(S.P, 1), S.comp(S.P, 0)), 30.0))), 3.0))), 0.4, 1.0))
finish(dome, R, S_plain('knit', (0.97, 0.97, 0.97), knit))
pom = sphere(B(0, 0.47, 0), 1, (0.085, 0.08, 0.085), 4); d = pom.modifiers.new('d', 'DISPLACE'); t = bpy.data.textures.new('pn', 'CLOUDS'); t.noise_scale = 0.012; d.texture = t; d.strength = 0.022; apply_all(pom)
bpy.ops.object.shade_smooth(); pom.name = 'fixed_pom'; finish(pom, R, S_plain('pom', (0.98, 0.97, 0.94)))

# ================= nœud (repère local : face vers +z, posé ensuite sur le côté de la tête) =================
R = root('ACC_bow')
for s in (-1, 1):   # boucles bouffantes : goutte pleine, pincée vers le nœud, légèrement creusée au milieu
    bm = bmesh.new(); NU, NV = 32, 20; V = []
    for i in range(NU + 1):
        u = i / NU; row = []
        for j in range(NV):
            t = j / NV * 2 * math.pi; w = math.sin(math.pi * u) ** 0.7; x = s * (0.012 + 0.085 * u)
            y = 0.048 * w * math.cos(t) * (0.45 + 0.55 * u); z = 0.026 * w * math.sin(t) * (0.6 + 0.4 * u) - 0.008 * u * math.cos(t) ** 2
            row.append(bm.verts.new(B(x, y, z)))
        V.append(row)
    for i in range(NU):
        for j in range(NV): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][(j + 1) % NV], V[i][(j + 1) % NV]))
    me = bpy.data.meshes.new('lp'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('tint_loop', me); sc.collection.objects.link(o); sel([o])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.002); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = 1; apply_all(o); bpy.ops.object.shade_smooth()
    finish(o, R, S_plain('lp', (0.96, 0.96, 0.96), lambda S, c: S.mix(c, S.rgb((0.7, 0.7, 0.7)), S.ramp(S.math('ABSOLUTE', S.comp(S.P, 0)), 0.03, 0.0))))
    tl = [(s * 0.012, -0.01, -0.004), (s * 0.032, -0.05, -0.006), (s * 0.052, -0.09, -0.002), (s * 0.06, -0.11, 0.002)]
    finish(tube('tint_tail', tl, 0, flat=(0.04, 0.01)), R, S_plain('tl', (0.88, 0.88, 0.88)))
kn = sphere(B(0, 0, 0.012), 1, (0.026, 0.03, 0.024), 3); kn.name = 'tint_knot'; finish(kn, R, S_plain('kn', (0.78, 0.78, 0.78)))

# ================= couronne de fleurs =================
R = root('ACC_flowercrown')
def ring_pt(a, rr=1.0, dy=0.0):   # anneau incliné qui épouse la tête (plus haut derrière)
    y = 0.2 - 0.06 * math.sin(a) + dy; k = math.sqrt(max(0.05, 1 - (y / 0.33) ** 2)) * 1.06 * rr
    return (0.37 * k * math.cos(a), y, 0.34 * k * math.sin(a))
for ph in (0, math.pi):   # deux tiges tressées
    pts = [ring_pt(a, 1.0, 0.012 * math.sin(a * 14 + ph)) for a in [k / 160 * 2 * math.pi for k in range(160)]]
    finish(tube('fixed_vine', pts, 0.011, closed=True), R, S_plain('vine', (0.36, 0.6, 0.27)))
cols = [(1.0, 1.0, 1.0), None, (1.0, 0.92, 0.55), None, (0.86, 0.78, 1.0), None, (1.0, 1.0, 1.0)]
for k in range(11):
    a = math.pi / 2 + (k - 5) * 0.36 + 0.02; c = Vector(ring_pt(a, 1.03)); n = Vector((c.x / 0.37 ** 2, (c.y) / 0.33 ** 2, c.z / 0.34 ** 2)).normalized()
    petals = []
    side = n.cross(Vector((0, 1, 0))).normalized(); up = side.cross(n).normalized()
    for q in range(5):
        b = q / 5 * 2 * math.pi; p = c + (side * math.cos(b) + up * math.sin(b)) * 0.036 + n * 0.012
        o = sphere(B(*p), 1, (0.03, 0.03, 0.022), 2); petals.append(o)
    pet = smooth_join(petals, ('tint_petals' if k % 2 else 'fixed_petals'), 0)
    finish(pet, R, S_plain('pt', (0.97, 0.97, 0.97) if k % 2 else [(1.0, 0.82, 0.88), (1.0, 0.93, 0.6), (0.88, 0.8, 1.0)][k // 2 % 3]))
    hc = c + n * 0.026; h = sphere(B(*hc), 1, (0.019, 0.019, 0.016), 2); h.name = 'fixed_heart'; finish(h, R, S_plain('ht', (1.0, 0.78, 0.25)))
    for sgn in (-1, 1):
        lc = c + side * sgn * 0.05 - n * 0.002; lf = sphere(B(*lc), 1, (0.03, 0.012, 0.016), 2); lf.name = 'fixed_leaf'; finish(lf, R, S_plain('lf', (0.4, 0.68, 0.3)))

# ================= écharpe (repère du corps) =================
R = root('ACC_scarf')
loop = []
for k in range(96):
    a = k / 96 * 2 * math.pi; loop.append((0.235 * math.cos(a), 0.37 + 0.012 * math.sin(a * 2), 0.245 * math.sin(a)))
sc_loop = tube('tint_loop', loop, 0.07, closed=True, res=14)
stripes = lambda S, c: S.mix(S.mix(c, S.rgb((0.72, 0.72, 0.72)), S.ramp(S.math('SINE', S.math('MULTIPLY', S.math('ARCTAN2', S.comp(S.P, 1), S.comp(S.P, 0)), 40.0)), 0.6, 1.0)), S.rgb((0.6, 0.6, 0.6)), S.ramp(S.math('SINE', S.math('MULTIPLY', S.math('ARCTAN2', S.comp(S.P, 1), S.comp(S.P, 0)), 5.0)), 0.75, 0.85))
finish(sc_loop, R, S_plain('scl', (0.97, 0.97, 0.97), stripes), ao_dist=0.04)
knot = sphere(B(0.12, 0.34, 0.26), 1, (0.075, 0.07, 0.06), 3); knot.name = 'tint_knot'; finish(knot, R, S_plain('sck', (0.9, 0.9, 0.9)))
for s, (dx, ln) in enumerate([(0.0, 0.2), (0.07, 0.16)]):
    tl = [(0.12 + dx * 0.4, 0.32, 0.285), (0.13 + dx, 0.25, 0.3), (0.14 + dx, 0.32 - ln, 0.29)]
    tail = tube('tint_tail', tl, 0, flat=(0.08, 0.03)); finish(tail, R, S_plain('sct', (0.94, 0.94, 0.94), lambda S, c: S.mix(c, S.rgb((0.65, 0.65, 0.65)), S.ramp(S.math('SINE', S.math('MULTIPLY', S.comp(S.P, 2), 60.0)), 0.7, 0.9))))
    for f in range(5):   # franges
        fx = tl[-1][0] - 0.03 + f * 0.015; fr = tube('tint_fringe', [(fx, tl[-1][1] + 0.005, tl[-1][2]), (fx, tl[-1][1] - 0.035, tl[-1][2] + 0.004)], 0.005); finish(fr, R, S_plain('fr', (0.88, 0.88, 0.88)))

# ================= lunettes (repère de la tête) =================
R = root('ACC_glasses')
EX, EY = 0.135, -0.023
def hz(x, y, off): return 0.34 * math.sqrt(max(0.0, 1 - (x / 0.37) ** 2 - (y / 0.33) ** 2)) + off
for s in (-1, 1):
    c = (s * EX, EY, hz(s * EX, EY, 0.02)); pts = []
    for k in range(48):
        t = k / 48 * 2 * math.pi; x = c[0] + 0.054 * math.cos(t); y = c[1] + 0.05 * math.sin(t); pts.append((x, y, hz(x, y, 0.02) * 0.35 + c[2] * 0.65))
    finish(tube('tint_rim', pts, 0.0115, closed=True), R, S_plain('rim', (0.85, 0.85, 0.85)))
    tp = [(s * 0.37 * 1.005 * math.sin(th), EY + 0.03, 0.34 * 1.005 * math.cos(th)) for th in [math.radians(d) for d in range(30, 84, 6)]]
    tp[0] = (s * (EX + 0.054), EY + 0.01, hz(EX + 0.054, EY, 0.015))
    finish(tube('tint_temple', tp, 0.0075), R, S_plain('tp', (0.8, 0.8, 0.8)))
br = [(-EX + 0.052, EY + 0.012, hz(EX - 0.052, EY, 0.022)), (0, EY + 0.065, hz(0, EY + 0.065, 0.024)), (EX - 0.052, EY + 0.012, hz(EX - 0.052, EY, 0.022))]
cu = [];
for k in range(13):
    t = k / 12; a, b, c2 = [Vector(p) for p in br]; cu.append(tuple(a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c2 * t * t))
finish(tube('tint_bridge', cu, 0.008), R, S_plain('bri', (0.85, 0.85, 0.85)))

bpy.context.view_layer.update()
sel([o for r in ROOTS for o in [r] + list(r.children_recursive)])
bpy.ops.export_scene.gltf(filepath='/home/claude/blender/out/accs.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=85, export_apply=True)
print('OK accs', len(ROOTS))
