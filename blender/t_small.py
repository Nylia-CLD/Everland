import sys, bpy; sys.path.insert(0, '.')
import small as S
from blib import reset
reset()
for r in [S.scallop('S_coquillage', (0.42, 0.62, 0.88)), S.scallop('S_nacre', (0.95, 0.93, 0.98)), S.flower_clump('FL_tulipe', 'tulipe'), S.flower_clump('FL_cosmos', 'cosmos'), S.flower_clump('FL_marguerite', 'marguerite'), S.branch('X_branche')]: S.park(r)
for r in S.ROOTS: r.location.x = 0
S.sel(list(bpy.data.objects)); bpy.ops.export_scene.gltf(filepath='/tmp/t_small.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_apply=True)
