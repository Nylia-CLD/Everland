"""Lissage Blender de modèles construits dans le jeu (boules + bâtonnets) :
chaque « pièce » animée (corps, tête, pattes…) devient UNE surface fondue et lisse, avec ses couleurs
d'origine peintes dessus (cuisson de couleur depuis les formes d'origine) + une ombre douce.
Les pièces brillantes (yeux, truffe, reflets) sont gardées telles quelles.
usage : python3 smooth.py -- src.glb out.glb [voxel_ratio] [tex]
"""
import bpy, sys, math
import numpy as np
from mathutils import Vector
sys.path.insert(0, '/home/claude/blender')
from blib import sel

a = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = a[0], a[1]; RATIO = float(a[2]) if len(a) > 2 else 70; TEX = int(a[3]) if len(a) > 3 else 256
PARTS = {'qbody', 'head', 'leg0', 'leg1', 'leg2', 'leg3', 'wingL', 'wingR', 'tail'}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
bpy.ops.import_scene.gltf(filepath=SRC)
roots = [o for o in bpy.data.objects if o.parent is None]
# on écarte les modèles les uns des autres pendant la cuisson (sinon l'ombre douce de l'un salit l'autre)
for i, r in enumerate(roots): r.location.x += i * 8
bpy.context.view_layer.update()

def base(n): return n.split('.')[0]
def part_of(o, root):
    p = o.parent
    while p is not None and p is not root and base(p.name) not in PARTS: p = p.parent
    return p

def bake_part(part, srcs, tag):
    # 1. copie fondue de toutes les formes de la pièce, en coordonnées du monde
    dup = []
    for s in srcs:
        d = s.copy(); d.data = s.data.copy(); bpy.context.scene.collection.objects.link(d); d.parent = None; d.matrix_world = s.matrix_world.copy(); dup.append(d)
    sel(dup); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for d in dup: d.data.materials.clear()
    sel(dup); bpy.ops.object.join(); o = bpy.context.object; o.name = tag
    dims = o.dimensions; size = max(dims.x, dims.y, dims.z); vox = max(0.0025, size / RATIO)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox
    c = o.modifiers.new('c', 'CORRECTIVE_SMOOTH'); c.iterations = 6; c.scale = 1.0; c.use_only_smooth = True
    sel([o]); [bpy.ops.object.modifier_apply(modifier=x.name) for x in list(o.modifiers)]
    nf = len(o.data.polygons); target = 2200 if base(part.name) in ('qbody', 'head') else 600
    if nf > target: dm = o.modifiers.new('d', 'DECIMATE'); dm.ratio = target / nf; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02); bpy.ops.object.mode_set(mode='OBJECT')
    # 2. cuisson : couleur des formes d'origine → image du modèle lissé, puis ombre douce
    mat = bpy.data.materials.new(tag + '_m'); mat.use_nodes = True; nt = mat.node_tree; o.data.materials.append(mat)
    img = bpy.data.images.new(tag + '_c', TEX, TEX); it = nt.nodes.new('ShaderNodeTexImage'); it.image = img; nt.nodes.active = it
    sel(srcs + [o], o); sc.cycles.samples = 4
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=vox * 3, max_ray_distance=vox * 8, margin=4, use_clear=True)
    col = np.array(img.pixels[:]).reshape(-1, 4).copy()
    img2 = bpy.data.images.new(tag + '_a', TEX, TEX); it.image = img2; sc.cycles.samples = 32
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = size * 0.35
    for s in srcs: s.hide_render = True
    sel([o]); bpy.ops.object.bake(type='AO', margin=4, use_clear=True)
    ao = np.array(img2.pixels[:]).reshape(-1, 4)[:, :1]; col[:, :3] *= 0.6 + 0.4 * ao
    img.pixels[:] = col.ravel(); it.image = img; img.pack()
    bs = nt.nodes['Principled BSDF']; nt.links.new(it.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 0.9
    # 3. la forme lissée prend la place des formes d'origine, attachée à la même articulation
    mw = o.matrix_world.copy(); o.parent = part; o.matrix_world = mw
    for s in srcs: bpy.data.objects.remove(s)

n = 0
for root in roots:
    groups = {}
    for o in root.children_recursive:
        if o.type != 'MESH' or o.get('keep'): continue
        p = part_of(o, root) or root
        groups.setdefault(p, []).append(o)
    for p, srcs in groups.items():
        n += 1; bake_part(p, srcs, base(root.name) + '_' + base(p.name) + '_s')
    print('lissé', root.name, len(groups), 'pièces', flush=True)

for i, r in enumerate(roots): r.location.x -= i * 8
sel(list(bpy.data.objects))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True, export_extras=True)
print('OK', OUT)
