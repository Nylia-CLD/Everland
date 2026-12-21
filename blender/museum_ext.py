"""Façade du musée : temple en pierre de taille (blocs crème), portique à deux colonnes cannelées, fronton
mouluré avec médaillon doré (ammonite), corniches vert-de-gris, grandes tentures rouges, entrée sombre et tapis rouge
sur trois marches. Sortie : out/buildings.glb (B_musee). Repère : z en haut, façade vers -y."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector
from blib import *
from bees import mat, box, slab, paint
from bees2 import lathe

OUT = '/home/claude/blender/out/'

def stone_mat(name, scale=1.0, tone=(0.88, 0.84, 0.74)):
    S = Shader(name); P = S.P
    uv_ = S.N.new('ShaderNodeCombineXYZ'); S.L.new(S.math('ADD', S.comp(P, 0), S.comp(P, 1)), uv_.inputs[0]); S.L.new(S.comp(P, 2), uv_.inputs[1])
    br = S.N.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 2.2 * scale; br.inputs['Mortar Size'].default_value = 0.012; br.inputs['Brick Width'].default_value = 0.9; br.inputs['Row Height'].default_value = 0.42; br.offset = 0.5
    br.inputs['Color1'].default_value = (*[c ** 2.2 for c in tone], 1); br.inputs['Color2'].default_value = (*[(c * 0.93) ** 2.2 for c in tone], 1); br.inputs['Mortar'].default_value = (*[(c * 0.78) ** 2.2 for c in tone], 1)
    S.L.new(uv_.outputs[0], br.inputs['Vector'])
    c = S.mix(br.outputs['Color'], S.rgb(tuple(v * 0.9 for v in tone)), S.math('MULTIPLY', S.noise(3, 4), 0.35))
    return S.out(c)

def plain_stone(name, tone=(0.9, 0.87, 0.78)):
    S = Shader(name); c = S.mix(S.rgb(tone), S.rgb(tuple(v * 0.9 for v in tone)), S.noise(6, 3)); return S.out(c)

def baked(o, m, size=1024, ao=0.5):
    uv(o, 0.004); bake(o, m.copy(), size, ao=ao, ao_dist=0.4); return o

def cube(loc, size, name='c'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = size; o.name = name; apply_all(o); return o

def fluted_column(x, y, z0, z1, r):
    n = 48; prof = []
    for i in range(13):
        t = i / 12; z = z0 + (z1 - z0) * t; rr = r * (1 - 0.1 * t); prof.append((rr, z))
    col = lathe('col', prof, n, colfn=lambda k, q: (0.92, 0.9, 0.84) if k % 4 else (0.74, 0.72, 0.66), cap_top=False, cap_bot=False)
    bm = bmesh.new(); bm.from_mesh(col.data)
    for v in bm.verts:
        a = math.atan2(v.co.y, v.co.x); k = round(a / (2 * math.pi / n)); f = 0.94 if k % 4 == 0 else 1.0; v.co.x *= f; v.co.y *= f   # cannelures
    bm.to_mesh(col.data); bm.free(); col.location = (x, y, 0)
    P = [col]
    base = lathe('base', [(r * 1.45, z0 - 0.22), (r * 1.45, z0 - 0.12), (r * 1.3, z0 - 0.1), (r * 1.25, z0 - 0.04), (r * 1.08, z0 - 0.02), (r * 1.02, z0)], 40, color=(0.9, 0.88, 0.8)); base.location = (x, y, 0); P.append(base)
    cap = lathe('cap', [(r * 0.92, z1), (r * 1.05, z1 + 0.04), (r * 1.3, z1 + 0.14), (r * 1.32, z1 + 0.16)], 40, color=(0.92, 0.9, 0.82)); cap.location = (x, y, 0); P.append(cap)
    P.append(paint(cube((x, y, z1 + 0.22), (r * 2.9, r * 2.9, 0.12)), mat('abacus', (0.9, 0.87, 0.78), 0.8)))
    for sx in (-1, 1):   # volutes ioniques
        bpy.ops.mesh.primitive_torus_add(major_radius=0.08, minor_radius=0.035, location=(x + sx * r * 1.25, y - r * 1.1, z1 + 0.1), rotation=(0, math.pi / 2, 0)); P.append(paint(bpy.context.object, mat('abacus', (0.9, 0.87, 0.78), 0.8)))
    return P

def banner(x, y, z0, z1, w):
    """tenture rouge à plis verticaux, bordure dorée, frange"""
    bm = bmesh.new(); col = bm.loops.layers.color.new('Col'); NX, NZ = 16, 6; vs = {}
    for i in range(NX + 1):
        for j in range(NZ + 1):
            u = i / NX; t = j / NZ; xx = x + (u - 0.5) * w; zz = z0 + (z1 - z0) * t
            yy = y - 0.03 * (0.5 + 0.5 * math.sin(u * math.pi * 6)) * (0.4 + 0.6 * (1 - t))
            vs[i, j] = bm.verts.new((xx, yy, zz))
    red = (0.72, 0.13, 0.14); redD = (0.52, 0.08, 0.1); gold = (0.92, 0.74, 0.3)
    for i in range(NX):
        for j in range(NZ):
            f = bm.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
            edge = i == 0 or i == NX - 1 or j == 0
            for l in f.loops:
                u = [k for k, v in vs.items() if v is l.vert][0][0] / NX
                c = gold if edge else (red if math.sin(u * math.pi * 6) > -0.3 else redD); l[col] = (*c, 1)
    me = bpy.data.meshes.new('banner'); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('banner', me); bpy.context.scene.collection.objects.link(o)
    from trees2 import vc_material
    o.data.materials.append(vc_material('bannervc', 0.9)); sd = o.modifiers.new('s', 'SOLIDIFY'); sd.thickness = 0.02; apply_all(o)
    rod = cyl((x - w / 2 - 0.08, y - 0.02, z1 + 0.05), (x + w / 2 + 0.08, y - 0.02, z1 + 0.05), 0.03, 0.03, 12); paint(rod, mat('gold', (0.9, 0.72, 0.3), 0.3, 0.7))
    ends = [paint(sphere((x + s * (w / 2 + 0.1), y - 0.02, z1 + 0.05), 0.055, sub=2), mat('gold', (0.9, 0.72, 0.3), 0.3, 0.7)) for s in (-1, 1)]
    return [o, rod] + ends

def build():
    P = []; stone = stone_mat('stone'); trim = plain_stone('trim'); teal = mat('teal', (0.42, 0.7, 0.64), 0.6); dark = mat('dark', (0.2, 0.13, 0.1), 1.0)
    # socle et murs en pierre de taille
    P.append(baked(cube((0, 0.1, 0.18), (8.2, 5.6, 0.36), 'plinth'), plain_stone('plinth', (0.78, 0.74, 0.66)), 1024))
    walls = cube((0, 0.15, 1.95), (7.6, 5.0, 3.2), 'walls'); P.append(baked(walls, stone, 2048))
    # pilastres d'angle et bandeaux
    for x in (-3.65, 3.65):
        P.append(baked(cube((x, -2.37, 1.95), (0.5, 0.18, 3.2), 'pil'), trim, 256))
    P.append(baked(cube((0, 0.15, 3.62), (7.9, 5.3, 0.16), 'frieze'), trim, 1024))
    P.append(baked(cube((0, 0.15, 3.76), (8.1, 5.5, 0.12), 'cornice'), trim, 1024))
    P.append(paint(cube((0, 0.15, 3.86), (8.15, 5.55, 0.08)), teal))
    # toit en croupe bas, vert-de-gris
    bm = bmesh.new(); a = [bm.verts.new(v) for v in [(-4.0, -2.55, 3.935), (4.0, -2.55, 3.935), (4.0, 2.85, 3.935), (-4.0, 2.85, 3.935), (-2.0, 0.15, 4.75), (2.0, 0.15, 4.75)]]
    bmesh.ops.convex_hull(bm, input=a); me = bpy.data.meshes.new('roof'); bm.to_mesh(me); bm.free(); rf = bpy.data.objects.new('roof', me); bpy.context.scene.collection.objects.link(rf); rf.data.materials.append(teal); P.append(rf)
    # portique : sol, deux colonnes, entablement
    P.append(baked(cube((0, -2.9, 0.42), (4.6, 1.1, 0.12), 'porch'), plain_stone('porch', (0.84, 0.8, 0.72)), 512))
    for x in (-1.55, 1.55): P += fluted_column(x, -3.15, 0.7, 3.1, 0.24)
    for x in (-2.15, 2.15): P.append(baked(cube((x, -2.5, 1.95), (0.42, 0.22, 3.2), 'pil2'), trim, 256))
    P.append(baked(cube((0, -2.95, 3.5), (4.9, 1.2, 0.4), 'entab'), trim, 512))
    P.append(baked(cube((0, -3.0, 3.76), (5.1, 1.3, 0.12), 'entab2'), trim, 512))
    # fronton triangulaire + rampants moulurés vert-de-gris
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in [(-2.5, -3.55, 3.82), (2.5, -3.55, 3.82), (0, -3.55, 4.85), (-2.5, -2.4, 3.82), (2.5, -2.4, 3.82), (0, -2.4, 4.85)]]
    bmesh.ops.convex_hull(bm, input=vs); me = bpy.data.meshes.new('ped'); bm.to_mesh(me); bm.free(); pd = bpy.data.objects.new('ped', me); bpy.context.scene.collection.objects.link(pd); P.append(baked(pd, trim, 512))
    th = math.atan2(1.03, 2.5)
    for sx in (-1, 1):
        down = Vector((sx * math.cos(th), 0, -math.sin(th)))
        P.append(slab(Vector((0, -3.62, 4.93)), down, 2.75, 1.35, 0.1, teal)); P[-1].location.y += 0.0
        s2 = slab(Vector((0, -3.6, 4.86)), down, 2.72, 0.12, 0.08, mat('trimw', (0.95, 0.93, 0.86), 0.7)); P.append(s2)
    # médaillon doré : ammonite en relief
    med = lathe('med', [(0.42, 0), (0.42, 0.05), (0.36, 0.07), (0, 0.07)], 48, color=(0.95, 0.78, 0.36)); med.rotation_euler = (math.pi / 2, 0, 0); med.location = (0, -3.56, 4.22); P.append(med)
    for k in range(60):
        t = k / 60; a = t * 4.2 * math.pi; r = 0.04 + 0.26 * t
        P.append(paint(sphere((math.cos(a) * r, -3.64, 4.22 + math.sin(a) * r), 0.022 + 0.02 * t, sub=1), mat('goldD', (0.8, 0.6, 0.22), 0.35, 0.6)))
    # entrée : grande ouverture sombre avec chambranle mouluré
    P.append(paint(cube((0, -2.46, 1.5), (1.9, 0.08, 2.3)), dark))
    for x in (-1.05, 1.05): P.append(baked(cube((x, -2.52, 1.5), (0.2, 0.12, 2.36), 'jamb'), trim, 128))
    P.append(baked(cube((0, -2.52, 2.75), (2.3, 0.14, 0.22), 'lintel'), trim, 128))
    # marches + tapis rouge
    for k in range(3): P.append(baked(cube((0, -3.6 - k * 0.32 + 0.16, 0.3 - k * 0.1), (4.6 + k * 0.3, 0.4 + k * 0.32 if k else 0.4, 0.2 - k * 0.0), 'step'), plain_stone('steps', (0.82, 0.78, 0.7)), 256))
    P.append(baked(cube((0, -3.95, -0.05), (5.3, 1.5, 0.3), 'stepbase'), plain_stone('steps2', (0.8, 0.76, 0.68)), 256))
    carpet = mat('carpet', (0.7, 0.12, 0.13), 0.9)
    P.append(paint(cube((0, -2.95, 0.485), (1.5, 1.1, 0.01)), carpet))
    for k in range(3): P.append(paint(cube((0, -3.62 - k * 0.32, 0.405 - k * 0.1), (1.5, 0.34, 0.012)), carpet))
    # grandes tentures rouges de part et d'autre
    for x in (-2.95, 2.95): P += banner(x, -2.42, 0.85, 3.1, 1.05)
    # lanternes en applique
    for x in (-1.85, 1.85):
        P.append(paint(cube((x, -2.58, 2.2), (0.18, 0.18, 0.26)), mat('lamp', (1.0, 0.86, 0.5), 0.3, emit=1.2)))
        P.append(paint(cube((x, -2.58, 2.36), (0.24, 0.24, 0.05)), mat('iron', (0.24, 0.23, 0.22), 0.45, 0.7)))
    root = bpy.data.objects.new('B_musee', None); bpy.context.scene.collection.objects.link(root)
    for p in P: p.parent = root
    return root

if __name__ == '__main__':
    reset(); build()
    sel([o for o in bpy.data.objects])
    bpy.ops.export_scene.gltf(filepath=OUT + 'buildings.glb', export_format='GLB', use_selection=True, export_apply=True, export_image_format='WEBP', export_image_quality=86)
    print('ok')
