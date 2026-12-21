# usage: blender -b -P preview.py -- file.glb out.png NAME1,NAME2,...
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; glb, out, names = a[0], a[1], a[2].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
roots = {o.name: o for o in bpy.data.objects if o.parent is None}
for o in list(roots.values()):
    if o.name not in names:
        for c in list(o.children_recursive) + [o]: bpy.data.objects.remove(c)
x = 0; W = []
for n in names:
    o = bpy.data.objects[n]; ms = [c for c in [o] + list(o.children_recursive) if c.type == 'MESH']
    pts = [c.matrix_world @ Vector(v) for c in ms for v in c.bound_box]; mn = min(p.x for p in pts); mx = max(p.x for p in pts)
    s = 1.0 / max(0.01, max(max(p.x for p in pts) - mn, max(p.y for p in pts) - min(p.y for p in pts), max(p.z for p in pts) - min(p.z for p in pts)))
    o.scale = (s, s, s); import os as _o; o.rotation_mode = 'XYZ'; o.rotation_euler.z += math.radians(float(_o.environ.get('YAW', '0'))); bpy.context.view_layer.update(); o.location.x = x - (mn + mx) / 2 * s; o.location.z = -min(p.z for p in pts) * s; x += 1.3
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.color_type = 'TEXTURE'; sc.display.shading.light = 'STUDIO'
sc.display.shading.show_cavity = False; sc.render.film_transparent = False; sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.85, 0.88, 0.8)
sc.render.resolution_x = int(300 * len(names)); sc.render.resolution_y = 330
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.3 * len(names); cx = (x - 1.3) / 2
import os
el = math.radians(float(os.environ.get('EL', '30'))); cam.location = (cx, -6 * math.cos(el), 0.5 + 6 * math.sin(el)); cam.rotation_euler = (math.pi / 2 - el, 0, 0)
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
