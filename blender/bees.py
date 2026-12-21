"""Ferme aux abeilles + arbre à poufs : ruches ouvragées (bois / bleue), étal de miel, tonneau, pots de miel,
ruche sauvage (tombe très rarement d'un arbre), pot de miel (objet), sac de poufs (fruit de l'arbre à poufs).
Sortie : out/bees.glb"""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector
from blib import *

OUT = '/home/claude/blender/out/'
MATS = {}
def mat(name, c, rough=0.75, metal=0.0, alpha=1.0, emit=0.0):
    k = (name, c, alpha)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[x ** 2.2 for x in c], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    if emit: b.inputs['Emission Color'].default_value = (*[x ** 2.2 for x in c], 1); b.inputs['Emission Strength'].default_value = emit
    MATS[k] = m; return m

def box(loc, size, m, bevel=0.015, name='b'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = size; o.name = name
    sel([o]); bpy.ops.object.transform_apply(scale=True)
    if bevel: md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = 2; apply_all(o)
    o.data.materials.append(m); return o

def slab(p0, down, length, width, thick, m):
    """planchette : part de p0, descend selon 'down' sur 'length', large de 'width' (axe y), épaisse de 'thick'"""
    n = Vector((0, 1, 0)).cross(down).normalized()
    if n.z < 0: n = -n
    y = Vector((0, width / 2, 0)); bm = bmesh.new(); vs = []
    for t in (0, length):
        for w in (-1, 1):
            for h in (0, thick): vs.append(bm.verts.new(p0 + down * t + y * w + n * h))
    bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('slab'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('slab', me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m); return o

def paint(o, m): o.data.materials.clear(); o.data.materials.append(m); return o

def group(name, parts):
    for p in parts: sel([p]); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    sel(parts); bpy.ops.object.join(); o = bpy.context.object; o.name = name + '_m'
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root); o.parent = root; return root

def comb_cells(cx, y, cz, r, n, m, face=-1):
    """alvéoles hexagonales (petits prismes creux) sur une face orientée vers -y"""
    out = []
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            x = cx + (i + (j % 2) * 0.5) * r * 1.8; z = cz + j * r * 1.56
            if (x - cx) ** 2 + ((z - cz) * 0.9) ** 2 > (n * r * 1.7) ** 2: continue
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r, depth=0.03, location=(x, y, z), rotation=(math.pi / 2, 0, math.pi / 6)); c = bpy.context.object
            sl = c.modifiers.new('s', 'SOLIDIFY'); sl.thickness = -r * 0.22; apply_all(c)
            bm = bmesh.new(); bm.from_mesh(c.data); caps = [f for f in bm.faces if abs(f.normal.y) > 0.9 and f.calc_center_median().y * face > 0]
            bmesh.ops.delete(bm, geom=caps, context='FACES'); bm.to_mesh(c.data); bm.free(); paint(c, m); out.append(c)
    return out

def hive(name, body, trim, roof):
    P = []
    wood = mat('legs', (0.55, 0.4, 0.27)); hon = mat('honey', (0.98, 0.66, 0.12), 0.25, emit=0.08); dark = mat('slot', (0.18, 0.12, 0.08))
    for x in (-0.24, 0.24):
        for y in (-0.2, 0.2): P.append(box((x, y, 0.08), (0.06, 0.06, 0.16), wood, 0.01))
    P.append(box((0, 0, 0.18), (0.62, 0.52, 0.05), trim))                 # plancher d'envol
    P.append(box((0, -0.28, 0.2), (0.3, 0.1, 0.02), trim, 0.005))           # planche d'envol
    for k, (z0, h) in enumerate([(0.21, 0.26), (0.48, 0.24)]):             # deux hausses
        P.append(box((0, 0, z0 + h / 2), (0.54, 0.46, h - 0.01), body))
        for s in range(4): P.append(box((0, -0.231, z0 + 0.03 + s * (h - 0.04) / 3.2), (0.52, 0.006, 0.012), trim, 0.002))   # lames
        P.append(box((0, -0.235, z0 + h - 0.008), (0.56, 0.02, 0.025), trim, 0.004)); P.append(box((0, -0.235, z0 + 0.006), (0.56, 0.02, 0.02), trim, 0.004))
        for x in (-0.15, 0.15): P.append(box((x, -0.238, z0 + h * 0.6), (0.08, 0.01, 0.025), dark, 0.004))   # poignées
    P.append(box((0, -0.235, 0.228), (0.16, 0.012, 0.025), dark, 0.003))  # trou de vol
    P.append(box((0, 0, 0.74), (0.6, 0.52, 0.04), trim))
    # toit à deux pans : 3 rangées de bardeaux de chaque côté + faîtière (géométrie construite à la main)
    th = 0.5; ridge = Vector((0, 0, 0.93))
    for sx in (-1, 1):
        down = Vector((sx * math.cos(th), 0, -math.sin(th)))
        for r in range(3):
            P.append(slab(ridge + down * (0.02 + r * 0.1) + Vector((0, 0, 0.012 * (2 - r))), down, 0.15, 0.64, 0.024, roof))
    P.append(box((0, 0, 0.94), (0.07, 0.66, 0.04), roof, 0.012))
    # rayon de miel qui déborde sur le côté droit + coulures
    cm = comb_cells(0.29, 0.0, 0.5, 0.032, 2, hon, face=1)
    for c in cm: c.rotation_euler = (0, 0, math.pi / 2); P.append(c)
    for k, (z, l) in enumerate([(0.55, 0.12), (0.45, 0.2), (0.38, 0.08)]):
        d = cyl((0.285, -0.12 + k * 0.12, z), (0.285, -0.12 + k * 0.12, z - l), 0.022, 0.012, 8); paint(d, hon); P.append(d)
        s = sphere((0.285, -0.12 + k * 0.12, z - l), 0.02, sub=2); paint(s, hon); P.append(s)
    return group(name, P)

def stall():
    P = []; wood = mat('stw', (0.62, 0.45, 0.3)); woodL = mat('stwl', (0.78, 0.6, 0.42)); cloth = mat('cloth', (0.95, 0.9, 0.78)); clothB = mat('clothb', (0.92, 0.7, 0.3))
    for x in (-0.7, 0.7):
        for y in (-0.32, 0.32): P.append(box((x, y, 0.75), (0.07, 0.07, 1.5), wood, 0.01))
    P.append(box((0, 0, 0.62), (1.5, 0.72, 0.06), woodL)); P.append(box((0, -0.34, 0.4), (1.46, 0.04, 0.42), wood))
    for s in range(6): P.append(box((-0.6 + s * 0.24, -0.365, 0.4), (0.02, 0.01, 0.42), woodL, 0.003))
    P.append(box((0, 0.2, 1.05), (1.4, 0.24, 0.04), woodL))                 # étagère du fond
    # auvent à festons (bandes crème / miel)
    for k in range(8):
        o = box((-0.66 + k * 0.19, -0.05, 1.58), (0.19, 0.9, 0.03), cloth if k % 2 else clothB, 0.005); o.rotation_euler = (0.32, 0, 0); P.append(o)
        sc = sphere((-0.66 + k * 0.19, -0.49, 1.44), 0.095, (1, 0.25, 0.6), 2); paint(sc, cloth if k % 2 else clothB); P.append(sc)
    # pots de miel sur le comptoir et l'étagère
    for k, (x, y, z) in enumerate([(-0.5, -0.1, 0.65), (-0.3, -0.12, 0.65), (0.25, -0.1, 0.65), (0.45, -0.06, 0.65), (-0.45, 0.2, 1.07), (-0.2, 0.2, 1.07), (0.1, 0.2, 1.07), (0.4, 0.2, 1.07)]):
        P += jar_parts((x, y, z), 0.7 + (k % 3) * 0.12)
    sg = box((0, -0.4, 1.36), (0.5, 0.03, 0.16), woodL, 0.01); P.append(sg)
    return group('ST_miel', P)

def jar_parts(at, s=1.0):
    x, y, z = at; hon = mat('honey', (0.98, 0.66, 0.12), 0.25, emit=0.08); glass = mat('glass', (0.95, 0.9, 0.8), 0.1); lid = mat('lid', (0.9, 0.82, 0.62)); str_ = mat('string', (0.6, 0.25, 0.18))
    P = []
    b = cyl((x, y, z), (x, y, z + 0.16 * s), 0.07 * s, 0.075 * s, 16); paint(b, hon); P.append(b)
    sp = sphere((x, y, z + 0.16 * s), 0.074 * s, (1, 1, 0.35), 2); paint(sp, hon); P.append(sp)
    c = cyl((x, y, z + 0.16 * s), (x, y, z + 0.2 * s), 0.055 * s, 0.055 * s, 14); paint(c, glass); P.append(c)
    cl = sphere((x, y, z + 0.205 * s), 0.085 * s, (1, 1, 0.3), 2); paint(cl, lid); P.append(cl)
    t = cyl((x, y, z + 0.185 * s), (x, y, z + 0.195 * s), 0.06 * s, 0.06 * s, 14); paint(t, str_); P.append(t)
    return P

def barrel(name='BR_tonneau'):
    P = []; wood = mat('barw', (0.62, 0.42, 0.25)); hoop = mat('hoop', (0.32, 0.3, 0.3), 0.5, 0.6)
    bm = bmesh.new(); rings = []
    for q in range(9):
        z = q / 8 * 0.72; f = 1 + 0.12 * (1 - ((z - 0.36) / 0.36) ** 2); rings.append([bm.verts.new((math.cos(k / 24 * 2 * math.pi) * 0.28 * f, math.sin(k / 24 * 2 * math.pi) * 0.28 * f, z)) for k in range(24)])
    for q in range(8):
        for k in range(24): bm.faces.new((rings[q][k], rings[q][(k + 1) % 24], rings[q + 1][(k + 1) % 24], rings[q + 1][k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    me = bpy.data.meshes.new('barrel'); bm.to_mesh(me); bm.free(); b = bpy.data.objects.new('barrel', me); bpy.context.scene.collection.objects.link(b)
    for p_ in me.polygons: p_.use_smooth = True
    paint(b, wood); P.append(b)
    for z in (0.1, 0.24, 0.48, 0.62):
        r = 0.28 * (1 + 0.12 * (1 - ((z - 0.36) / 0.36) ** 2)) + 0.004
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.012, location=(0, 0, z)); t = bpy.context.object; paint(t, hoop); P.append(t)
    lidm = cyl((0, 0, 0.72), (0, 0, 0.735), 0.27, 0.27, 24); paint(lidm, mat('barlid', (0.7, 0.5, 0.32))); P.append(lidm)
    return group(name, P)

def pots():
    P = []; terr = mat('terra', (0.78, 0.48, 0.3)); cream = mat('cream', (0.95, 0.88, 0.72))
    for k, (x, y, s) in enumerate([(0, 0, 1.4), (0.22, 0.12, 1.0), (-0.2, 0.14, 1.1), (0.08, -0.2, 0.8)]):
        o = sphere((x, y, 0.13 * s), 0.13 * s, (1, 1, 1.1), 3); paint(o, terr if k % 2 == 0 else cream); P.append(o)
        n = cyl((x, y, 0.24 * s), (x, y, 0.3 * s), 0.06 * s, 0.075 * s, 14); paint(n, terr if k % 2 == 0 else cream); P.append(n)
        if k == 0:
            dr = cyl((x + 0.05, y - 0.1, 0.27 * s), (x + 0.06, y - 0.12, 0.12 * s), 0.02, 0.012, 8); paint(dr, mat('honey', (0.98, 0.66, 0.12), 0.25, emit=0.08)); P.append(dr)
    return group('PT_miel', P)

def wild_comb():
    hon = mat('combo', (0.95, 0.58, 0.12), 0.4); edge = mat('combe', (0.82, 0.48, 0.1), 0.5)
    body = sphere((0, 0, 0.2), 0.2, (1, 0.85, 1.15), 4)
    bm = bmesh.new(); bm.from_mesh(body.data)
    for v in bm.verts:
        t = (v.co.z + 0.2) / 0.4
        v.co.x *= 0.75 + 0.35 * math.sin(t * math.pi * 0.9); v.co.y *= 0.75 + 0.35 * math.sin(t * math.pi * 0.9)
    bm.to_mesh(body.data); bm.free(); paint(body, edge)
    stem = cyl((0, 0, 0.38), (0.02, 0, 0.47), 0.03, 0.015, 8); paint(stem, mat('stem', (0.5, 0.32, 0.15)))
    cells = comb_cells(0.0, -0.165, 0.17, 0.034, 2, hon)
    return group('IT_ruche_sauvage', [body, stem] + cells)

def money_bag(name):
    cloth = mat('bag', (0.86, 0.68, 0.36), 0.95); rib = mat('ribbon', (0.82, 0.18, 0.18), 0.6); star = mat('star', (1.0, 0.82, 0.22), 0.35, 0.3, emit=0.15)
    b = sphere((0, 0, 0.17), 0.17, (1, 0.9, 1.0), 4)
    bm = bmesh.new(); bm.from_mesh(b.data)
    for v in bm.verts:
        if v.co.z > 0.05: f = max(0.28, 1 - (v.co.z - 0.05) / 0.14 * 0.72); v.co.x *= f; v.co.y *= f
    bm.to_mesh(b.data); bm.free(); paint(b, cloth)
    top = sphere((0, 0, 0.37), 0.075, (1, 1, 0.7), 3); paint(top, cloth)
    fr = []
    for k in range(6):   # fronces du haut
        a = k / 6 * 2 * math.pi; f = cyl((0, 0, 0.33), (math.cos(a) * 0.08, math.sin(a) * 0.08, 0.42), 0.02, 0.01, 6); paint(f, cloth); fr.append(f)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.06, minor_radius=0.016, location=(0, 0, 0.32)); t = bpy.context.object; paint(t, rib)
    loops = [sphere((sx * 0.06, -0.04, 0.33), 0.035, (1.2, 0.5, 0.8), 2) for sx in (-1, 1)]
    for l in loops: paint(l, rib)
    # étoile scintillante à 4 branches (l'emblème des Poufs) en relief sur le devant
    bm = bmesh.new(); pts = []
    for k in range(8):
        a = k / 8 * 2 * math.pi + math.pi / 2; r = 0.085 if k % 2 == 0 else 0.026; pts.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    bm.faces.new(pts); me = bpy.data.meshes.new('star'); bm.to_mesh(me); bm.free()
    so = bpy.data.objects.new('star', me); bpy.context.scene.collection.objects.link(so); so.location = (0, -0.166, 0.15)
    sd = so.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.02; apply_all(so); paint(so, star)
    return group(name, [b, top, t, so] + loops + fr)

if __name__ == '__main__':
    reset()
    hive('HV_bois', mat('hb', (0.86, 0.72, 0.52)), mat('ht', (0.7, 0.54, 0.36)), mat('hr', (0.5, 0.48, 0.46)))
    hive('HV_bleu', mat('bb', (0.36, 0.5, 0.74)), mat('bt', (0.27, 0.36, 0.55)), mat('br', (0.46, 0.44, 0.42)))
    stall(); barrel(); pots()
    j = group('IT_miel', jar_parts((0, 0, 0), 1.3))
    wild_comb()
    money_bag('F_poufs'); money_bag('IT_sac_poufs')
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + 'bees.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('roots', [o.name for o in bpy.data.objects if o.parent is None])
