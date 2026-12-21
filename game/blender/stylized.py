# Modèles stylisés « doux » pour Petite Île à Deux : sapins en étages arrondis, rochers galets.
# Lancement : python3 blender/stylized.py  -> public/stylized.glb
import bpy, bmesh, math, random, sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
OUT = sys.argv[-1] if sys.argv[-1].endswith('.glb') else '/home/claude/game/public/stylized.glb'
mats = {}
def mat(name, rgb, rough=0.8):
    if name in mats: return mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    mats[name] = m; return m
def srgb(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def finish(o, bevel=0.0, sub=0, smooth=True):
    bpy.context.view_layer.objects.active = o
    if bevel: m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 2; m.limit_method = 'ANGLE'
    if sub: m = o.modifiers.new('s', 'SUBSURF'); m.levels = sub; m.render_levels = sub
    if smooth: bpy.ops.object.shade_smooth()
    return o
def cone(r1, r2, h, z, seg, m, name):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=h, location=(0, 0, z + h / 2))
    o = bpy.context.object; o.name = name; o.data.materials.append(m); return o
def join(objs, name):
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); return o

# --- sapins : 3 ou 4 étages de cônes arrondis, légèrement décalés, sommet doux
for v in range(4):
    random.seed(v * 7 + 1)
    leaf = mat('pine_leaf_%d' % v, srgb([0x3f8f5a, 0x4a9a5e, 0x3a8452, 0x52a464][v]), 0.75)
    leaf2 = mat('pine_leaf2_%d' % v, srgb([0x5aae6c, 0x66b874, 0x52a066, 0x74c47e][v]), 0.75)
    bark = mat('pine_bark', srgb(0x8a5a3a), 0.9)
    parts = [finish(cone(0.16, 0.12, 0.9, 0, 10, bark, 't'), 0.03, 1)]
    tiers = 4 if v % 2 == 0 else 3; z = 0.55
    for k in range(tiers):
        r = 1.05 - k * (0.8 / tiers); h = 1.0 - k * 0.12
        c = cone(r, r * 0.18, h, z, 14, leaf if k % 2 == 0 else leaf2, 'c')
        bm = bmesh.new(); bm.from_mesh(c.data)
        for vert in bm.verts:   # bord festonné + légère torsion
            if vert.co.z < z + 0.05 - (z + h / 2):
                a = math.atan2(vert.co.y, vert.co.x); vert.co.z += 0.06 * math.sin(a * 7 + k)
        bm.to_mesh(c.data); bm.free()
        c.rotation_euler.z = random.random() * 6; c.location.x = (random.random() - 0.5) * 0.06
        parts.append(finish(c, 0.12, 1)); z += h * 0.55
    top = cone(0.22, 0.02, 0.45, z - 0.05, 10, leaf2, 'top'); parts.append(finish(top, 0.06, 1))
    join(parts, 'SPine_%d' % v)
    bpy.context.object.location.x = v * 4

# --- rochers galets : icosphère déformée, arrondie, deux tons
for v in range(4):
    random.seed(100 + v)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.5, location=(v * 2, 6, 0))
    o = bpy.context.object; o.name = 'SRock_%d' % v
    for vert in o.data.vertices:
        p = vert.co; n = p.normalized()
        p *= 1 + (random.random() - 0.5) * 0.35
        p.z *= [1.05, 0.85, 1.15, 0.9][v]
        if p.z < -0.05: p.z *= 0.3
    o.data.materials.append(mat('rock_%d' % v, srgb([0xb8b2a6, 0xa8a49c, 0xc4bcae, 0x9c9a94][v]), 0.85))
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1
    bpy.ops.object.shade_smooth(); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s')
    o.location = (v * 2, 6, 0); bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY'); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    mn = min((o.matrix_world @ vv.co).z for vv in o.data.vertices); o.location.z -= mn
    bpy.context.scene.cursor.location = (o.location.x, o.location.y, 0); bpy.ops.object.origin_set(type='ORIGIN_CURSOR'); bpy.context.scene.cursor.location = (0, 0, 0)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True)
print('OK', OUT)
