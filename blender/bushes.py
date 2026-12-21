"""Buissons réalistes, même technique que les arbres validés : volume plein recouvert de feuilles en tuiles,
intérieur cuit à la couleur des feuilles. BU_0..3 (formes variées), BUB_0..1 (avec points d'accroche bp* pour les baies)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, math, random
from mathutils import Vector
from blib import *
from trees import finish
from trees2 import vc_material
from trees3 import shell_from, cover, bake_shell

OUT = '/home/claude/blender/out/'
SHAPES = [
    [(0, 0, 0.42, 0.55, 0.8), (0.32, 0.1, 0.32, 0.38, 0.85), (-0.3, -0.08, 0.3, 0.4, 0.85), (0.05, -0.3, 0.3, 0.36, 0.85)],   # rond touffu
    [(0, 0, 0.36, 0.5, 0.7), (0.45, 0.05, 0.3, 0.36, 0.8), (-0.45, -0.05, 0.3, 0.38, 0.8)],                                  # étalé
    [(0, 0, 0.5, 0.42, 1.0), (0.18, 0.12, 0.85, 0.3, 1.0), (-0.2, -0.1, 0.3, 0.38, 0.8)],                                   # haut
    [(0, 0, 0.3, 0.42, 0.75), (0.28, 0.2, 0.26, 0.3, 0.8), (-0.26, 0.15, 0.24, 0.3, 0.8), (0.0, -0.28, 0.25, 0.3, 0.8)],    # bas et rond
]

def bush(name, shape, seed, style='maple', size=0.2, berries=0):
    sh = shell_from([sphere((x, y, z), r, (1, 1, q), 4) for x, y, z, r, q in shape], 'shell', voxel=0.03, smooth=8, target=2200)
    L = cover(sh, style, size, size * 0.5, seed, (0, 0, 0.35), 0.22, nzmin=-0.2)
    lv = L.obj('leaves', vc_material('leafvc')); bake_shell(sh, lv, name + '_sh', 256)
    # quelques tiges brunes visibles au pied
    st = []
    for k in range(5):
        a = k / 5 * 2 * math.pi + seed; o = cyl((math.cos(a) * 0.08, math.sin(a) * 0.08, -0.02), (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.25), 0.025, 0.012, 5); st.append(o)
    stems = st[0]
    if len(st) > 1:
        sel(st, st[0]); bpy.ops.object.join()
    stems.name = 'stems'; m = bpy.data.materials.new('stem'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.22, 0.14, 0.08, 1); stems.data.materials.append(m)
    extra = []
    if berries:
        pts = surface_points(sh, berries, seed, zmin=0.15, zmax=0.6, center=(0, 0, 0.35))
        for k, (p, nr) in enumerate(pts):
            e = bpy.data.objects.new(f'bp{k}', None); e.location = p + nr * 0.03; bpy.context.scene.collection.objects.link(e); extra.append(e)
    sh.name = 'leavescore'
    return finish([sh, lv, stems], name, extra)

if __name__ == '__main__':
    reset(); roots = []
    for v, shp in enumerate(SHAPES): roots.append(bush(f'BU_{v}', shp, 21 + v * 5, 'maple' if v % 2 == 0 else 'oval', 0.19 if v % 2 == 0 else 0.16))
    for v in range(2): roots.append(bush(f'BUB_{v}', SHAPES[v * 3], 40 + v, 'oval', 0.16, berries=14))
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + 'bushes.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True)
    print('ok', len(roots))
