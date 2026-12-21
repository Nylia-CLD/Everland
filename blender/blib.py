"""Boîte à outils Blender (sans interface) pour les modèles de Petite Île à Deux.
Formes fondues (remesh voxel + lissage), dépliage UV, couleurs et ombrage cuits dans une image, export GLB."""
import bpy, bmesh, math, random
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16

def sel(objs, active=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = active or objs[0]

def sphere(loc, r, scale=(1, 1, 1), sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc); o = bpy.context.object; o.scale = scale; return o

def cyl(a, b, ra, rb, n=16):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=ra, radius2=rb, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return o

def apply_all(o):
    sel([o]); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def fuse(objs, voxel=0.03, smooth=8, name='obj', decimate=None, target=None):
    """fond plusieurs formes en une seule surface lisse"""
    for o in objs: sel([o]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    sel(objs); bpy.ops.object.join(); o = bpy.context.object; o.name = name
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    if smooth: s = o.modifiers.new('s', 'CORRECTIVE_SMOOTH'); s.iterations = smooth; s.smooth_type = 'SIMPLE'; s.use_only_smooth = True
    if decimate: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = decimate
    apply_all(o)
    if target and len(o.data.polygons) > target: d = o.modifiers.new('d2', 'DECIMATE'); d.ratio = target / len(o.data.polygons); apply_all(o)
    bpy.ops.object.shade_smooth(); return o

def uv(o, margin=0.01):
    sel([o]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin); bpy.ops.object.mode_set(mode='OBJECT')

# ---------- matières procédurales (cuites ensuite dans une image) ----------
class Shader:
    """petit constructeur de nœuds : couleurs par zones en coordonnées objet"""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.nt = self.m.node_tree; self.N = self.nt.nodes; self.L = self.nt.links
        self.bsdf = self.N['Principled BSDF']; self.bsdf.inputs['Roughness'].default_value = 0.85
        tc = self.N.new('ShaderNodeTexCoord'); self.P = tc.outputs['Object']; self.Nrm = tc.outputs['Normal']
    def rgb(self, c):
        n = self.N.new('ShaderNodeRGB'); n.outputs[0].default_value = (*[x ** 2.2 for x in c], 1); return n.outputs[0]   # couleurs données en sRGB (comme à l'écran)
    def mix(self, a, b, fac):
        n = self.N.new('ShaderNodeMix'); n.data_type = 'RGBA'; self.L.new(fac, n.inputs['Factor']); self.L.new(a, n.inputs[6]); self.L.new(b, n.inputs[7]); return n.outputs[2]
    def math(self, op, a, b=None, v=None):
        n = self.N.new('ShaderNodeMath'); n.operation = op
        if isinstance(a, (int, float)): n.inputs[0].default_value = a
        else: self.L.new(a, n.inputs[0])
        if b is not None:
            if isinstance(b, (int, float)): n.inputs[1].default_value = b
            else: self.L.new(b, n.inputs[1])
        return n.outputs[0]
    def vmath(self, op, a, b=None, scale=None):
        n = self.N.new('ShaderNodeVectorMath'); n.operation = op; self.L.new(a, n.inputs[0])
        if b is not None:
            if isinstance(b, tuple): n.inputs[1].default_value = b
            else: self.L.new(b, n.inputs[1])
        if scale is not None: n.inputs['Scale'].default_value = scale
        return n.outputs[1] if op in ('LENGTH', 'DOT_PRODUCT', 'DISTANCE') else n.outputs[0]
    def comp(self, v, i):
        n = self.N.new('ShaderNodeSeparateXYZ'); self.L.new(v, n.inputs[0]); return n.outputs[i]
    def ellipse(self, c, r, soft=0.08):
        """masque 1 dans un ellipsoïde (centre c, rayons r), bord net mais anti-crénelé"""
        d = self.vmath('SUBTRACT', self.P, tuple(c)); d = self.vmath('DIVIDE', d, tuple(r)); L = self.vmath('LENGTH', d)
        n = self.N.new('ShaderNodeMapRange'); n.inputs['From Min'].default_value = 1 - soft; n.inputs['From Max'].default_value = 1; n.inputs['To Min'].default_value = 1; n.inputs['To Max'].default_value = 0; self.L.new(L, n.inputs['Value']); return n.outputs[0]
    def ramp(self, v, lo, hi):
        n = self.N.new('ShaderNodeMapRange'); n.inputs['From Min'].default_value = lo; n.inputs['From Max'].default_value = hi; self.L.new(v, n.inputs['Value']); n.clamp = True; return n.outputs[0]
    def noise(self, scale=5, detail=2):
        n = self.N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; self.L.new(self.P, n.inputs['Vector']); return n.outputs['Fac']
    def out(self, col):
        self.L.new(col, self.bsdf.inputs['Base Color']); return self.m

def bake(o, mat, size=512, ao=0.0, path=None, ao_dist=0.25):
    """cuit la couleur (et l'occlusion douce si ao>0) dans une image collée au modèle"""
    o.data.materials.clear(); o.data.materials.append(mat)
    img = bpy.data.images.new(o.name + '_col', size, size)
    nt = mat.node_tree; it = nt.nodes.new('ShaderNodeTexImage'); it.image = img; nt.nodes.active = it
    sel([o]); sc = bpy.context.scene; sc.cycles.samples = 4
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=6, use_clear=True)
    if ao > 0:
        import numpy as np
        col = np.array(img.pixels[:]).reshape(-1, 4).copy()
        img2 = bpy.data.images.new(o.name + '_ao', size, size); it.image = img2; sc.cycles.samples = 48; sc.world = sc.world or bpy.data.worlds.new('w')
        bpy.context.scene.world.light_settings.distance = ao_dist
        bpy.ops.object.bake(type='AO', margin=6, use_clear=True)
        a = np.array(img2.pixels[:]).reshape(-1, 4)[:, :1]
        col[:, :3] *= (1 - ao) + ao * a; img.pixels[:] = col.ravel(); it.image = img
    # la matière finale lit simplement l'image
    for l in list(nt.links):
        if l.to_node == nt.nodes['Principled BSDF'] and l.to_socket.name == 'Base Color': nt.links.remove(l)
    nt.links.new(it.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); it.image = img
    img.file_format = 'PNG'
    if path: img.filepath_raw = path; img.save()
    return img

def export(objs, path):
    sel(objs); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=88, export_apply=True)

def surface_points(o, n, seed=1, zmin=-0.3, zmax=0.6, center=None):
    """points posés à la surface (pour fruits) par lancer de rayons depuis le centre"""
    rnd = random.Random(seed); c = Vector(center) if center else o.location.copy(); pts = []
    for k in range(n * 6):
        if len(pts) >= n: break
        a = (k / n) * 2 * math.pi + rnd.random() * 0.6; e = zmin + rnd.random() * (zmax - zmin); d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
        ok, loc, nor, _ = o.ray_cast(c + d * 3, -d)
        if ok and all((loc - p[0]).length > 0.55 for p in pts): pts.append((loc.copy(), nor.copy()))
    return pts
